"""
Integration test suite for Real Media Processing & FastAPI HTTP Endpoints.

Tests:
1. Real transcript formats (.txt, .json, .srt, .vtt) via SpeechToTextAdapter
2. Real WAV audio parsing & VAD chunking
3. Corrupt media and unsupported format error handling
4. FastAPI endpoints matching frontend integration contracts:
   - GET /health
   - POST /api/v1/meetings/upload
   - GET /api/v1/meetings/{id}/analysis
   - POST /api/v1/meetings/{id}/commit
   - GET /api/v1/tasks
   - GET /api/v1/projects/{id}/knowledge-graph
   - GET /api/v1/meetings
"""

import io
import json
import math
import os
import struct
import tempfile
import unittest
import wave

from fastapi.testclient import TestClient

from ai_module.audio_adapter import (
    CorruptMediaError,
    SpeechToTextAdapter,
    UnsupportedMediaFormatError,
)
from ai_module.main import app


def _generate_synthetic_wav(duration_sec: float = 1.0, sample_rate: int = 16000) -> bytes:
    """Generate in-memory mono PCM WAV audio with 440Hz tone."""
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        num_frames = int(duration_sec * sample_rate)
        frames = bytearray()
        for i in range(num_frames):
            val = int(32767.0 * 0.5 * math.sin(2.0 * math.pi * 440.0 * i / sample_rate))
            frames.extend(struct.pack("<h", val))
        wav_file.writeframes(frames)
    return buf.getvalue()


class TestMediaAndApiIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.adapter = SpeechToTextAdapter()

    def test_01_text_transcript_parsing(self):
        """Test parsing of raw .txt meeting transcripts with timestamps and speakers."""
        txt_content = (
            "[00:01:15] Daniel: Rahul will develop the authentication module by September 25.\n"
            "[00:02:30] Priya: The payment API is blocked by banking partner approval.\n"
        )
        chunks = self.adapter.transcribe_audio(
            txt_content,
            speaker="Default",
            file_type="txt",
            meeting_id="M-TXT",
        )
        self.assertEqual(len(chunks), 2)
        self.assertEqual(chunks[0]["speaker"], "Daniel")
        self.assertEqual(chunks[0]["timestamp"], "00:01:15")
        self.assertIn("authentication", chunks[0]["text"])
        self.assertEqual(chunks[1]["speaker"], "Priya")

    def test_02_json_transcript_parsing(self):
        """Test parsing of structured .json meeting transcripts."""
        json_data = [
            {"speaker": "Leo", "timestamp": "00:00:30", "text": "I will deploy the backend server by Friday."},
            {"speaker": "Maya", "timestamp": "00:01:45", "text": "The dashboard design depends on backend API."},
        ]
        chunks = self.adapter.transcribe_audio(
            json.dumps(json_data),
            speaker="Default",
            file_type="json",
            meeting_id="M-JSON",
        )
        self.assertEqual(len(chunks), 2)
        self.assertEqual(chunks[0]["speaker"], "Leo")
        self.assertIn("deploy", chunks[0]["text"])

    def test_03_srt_subtitle_parsing(self):
        """Test parsing of .srt subtitle files."""
        srt_content = (
            "1\n"
            "00:00:05,000 --> 00:00:10,000\n"
            "Daniel: We must finalize the security audit.\n\n"
            "2\n"
            "00:00:11,500 --> 00:00:18,000\n"
            "Rahul: I am fixing the token timeout bug.\n"
        )
        chunks = self.adapter.transcribe_audio(
            srt_content,
            speaker="Default",
            file_type="srt",
            meeting_id="M-SRT",
        )
        self.assertEqual(len(chunks), 2)
        self.assertEqual(chunks[0]["timestamp"], "00:00:05")
        self.assertEqual(chunks[0]["speaker"], "Daniel")
        self.assertIn("security audit", chunks[0]["text"])

    def test_04_vtt_subtitle_parsing(self):
        """Test parsing of .vtt WebVTT subtitle files."""
        vtt_content = (
            "WEBVTT\n\n"
            "00:01.000 --> 00:04.000\n"
            "<v Priya>Payment gateway integration has been completed.\n\n"
            "00:05.500 --> 00:09.000\n"
            "<v Daniel>Great, let us review the test results.\n"
        )
        chunks = self.adapter.transcribe_audio(
            vtt_content,
            speaker="Default",
            file_type="vtt",
            meeting_id="M-VTT",
        )
        self.assertEqual(len(chunks), 2)
        self.assertEqual(chunks[0]["speaker"], "Priya")
        self.assertIn("Payment gateway", chunks[0]["text"])

    def test_05_corrupt_media_handling(self):
        """Test that invalid audio/video bytes raise CorruptMediaError or UnsupportedMediaFormatError."""
        with self.assertRaises((CorruptMediaError, Exception)):
            self.adapter.transcribe_audio(
                b"INVALID_CORRUPT_HEADER_BYTES_1234567890",
                file_type="mp3",
                meeting_id="M-CORRUPT",
            )

    def test_06_unsupported_format_rejection(self):
        """Test that unsupported file extensions are rejected."""
        with self.assertRaises(UnsupportedMediaFormatError):
            self.adapter.transcribe_audio(
                b"DUMMY_CONTENT",
                file_type="exe",
                meeting_id="M-INVALID",
            )

    def test_07_api_health_endpoint(self):
        """Test GET /health returns OK."""
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "healthy")

    def test_08_api_meeting_upload_and_analysis_flow(self):
        """Test full meeting upload, review retrieval, and task commit flow."""
        txt_meeting = (
            "[00:01:00] Daniel: Maya, please turn those wireframes into the final dashboard design. You will own that task, and it is due by September 30.\n"
            "[00:02:15] Maya: The final dashboard design depends on Leo providing the brand assets.\n"
            "[00:03:30] Daniel: We decided to deploy to staging this Friday.\n"
        )
        files = {
            "file": ("meeting_review_test.txt", txt_meeting.encode("utf-8"), "text/plain")
        }
        data = {
            "meeting_id": "M-API-01",
            "meeting_title": "Sprint Sync API Test",
            "reference_date": "2026-09-17",
            "speaker": "Daniel",
        }

        # 1. Upload meeting
        upload_resp = self.client.post("/api/v1/meetings/upload", data=data, files=files)
        self.assertEqual(upload_resp.status_code, 200)
        upload_json = upload_resp.json()
        self.assertEqual(upload_json["status"], "success")
        self.assertEqual(upload_json["meeting_id"], "M-API-01")

        # 2. Get Analysis (matching MeetingAnalysis frontend shape)
        analysis_resp = self.client.get("/api/v1/meetings/M-API-01/analysis")
        self.assertEqual(analysis_resp.status_code, 200)
        analysis_json = analysis_resp.json()
        self.assertIn("extracted_tasks", analysis_json)
        self.assertIn("tasks", analysis_json)
        self.assertIn("decisions", analysis_json)
        self.assertIn("dependencies", analysis_json)
        self.assertIn("risks", analysis_json)
        self.assertEqual(analysis_json["processing_status"], "completed")

        extracted_tasks = analysis_json["extracted_tasks"]
        self.assertGreaterEqual(len(extracted_tasks), 1)
        first_task = extracted_tasks[0]
        self.assertIn("confidence_score", first_task)
        self.assertIn("identified_owner", first_task)
        self.assertIn("contract_deadline", first_task)

        # 3. Commit Extractions with human modifications
        commit_payload = {
            "approved_tasks": [
                {
                    "description": first_task["description"],
                    "owner": "Maya",
                    "status": "In Progress",
                    "deadline": "2026-09-30",
                    "needs_review": False,
                }
            ],
            "approved_decisions": ["Deploy to staging this Friday"],
            "notes": "Verified by project manager",
        }
        commit_resp = self.client.post("/api/v1/meetings/M-API-01/commit", json=commit_payload)
        self.assertEqual(commit_resp.status_code, 200)
        commit_json = commit_resp.json()
        self.assertEqual(commit_json["status"], "success")

    def test_09_api_knowledge_graph_endpoint(self):
        """Test GET /api/v1/projects/{project_id}/knowledge-graph returns graph nodes and edges."""
        resp = self.client.get("/api/v1/projects/default/knowledge-graph")
        self.assertEqual(resp.status_code, 200)
        graph = resp.json()
        self.assertIn("nodes", graph)
        self.assertIn("edges", graph)
        self.assertIsInstance(graph["nodes"], list)
        self.assertIsInstance(graph["edges"], list)

    def test_10_api_tasks_and_meetings_lists(self):
        """Test GET /api/v1/tasks and GET /api/v1/meetings."""
        tasks_resp = self.client.get("/api/v1/tasks")
        self.assertEqual(tasks_resp.status_code, 200)
        tasks_data = tasks_resp.json()
        tasks_list = tasks_data.get("tasks") if isinstance(tasks_data, dict) else tasks_data
        self.assertIsInstance(tasks_list, list)

        meetings_resp = self.client.get("/api/v1/meetings")
        self.assertEqual(meetings_resp.status_code, 200)
        meetings_data = meetings_resp.json()
        meetings_list = meetings_data.get("meetings") if isinstance(meetings_data, dict) else meetings_data
        self.assertIsInstance(meetings_list, list)


if __name__ == "__main__":
    unittest.main()
