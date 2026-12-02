"""
Speech-to-Text and Media Processing Adapter Module.

Provides genuine media processing for meeting video, audio, and transcript files:
- Video: .mp4, .webm
- Audio: .mp3, .wav, .m4a, .aac, .flac, .ogg
- Transcripts: .txt, .json, .srt, .vtt

Features:
- Video audio extraction and audio transcoding to 16kHz mono WAV via FFmpeg (imageio-ffmpeg).
- Media validation: rejects empty files, corrupt files, missing audio streams, and unsupported formats.
- Speech recognition via pretrained Whisper model (openai/whisper-tiny) from HuggingFace Transformers.
- Energy-based Voice Activity Detection (VAD) chunking with start and end timestamps.
- Genuine transcript parsing for SRT, VTT, JSON, and text meeting files.
- Strict error handling: never fabricates placeholder transcripts on failure.
"""

from __future__ import annotations
import json
import logging
import os
from pathlib import Path
import re
import subprocess
import tempfile
from typing import Any, Dict, List, Optional, Tuple
import wave

import numpy as np

logger = logging.getLogger("ai_meeting_action_tracker.audio")

# Supported file extensions
SUPPORTED_VIDEO_FORMATS = {".mp4", ".webm"}
SUPPORTED_AUDIO_FORMATS = {".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg"}
SUPPORTED_TRANSCRIPT_FORMATS = {".txt", ".json", ".srt", ".vtt"}
ALL_SUPPORTED_FORMATS = (
    SUPPORTED_VIDEO_FORMATS | SUPPORTED_AUDIO_FORMATS | SUPPORTED_TRANSCRIPT_FORMATS
)


class MediaValidationError(Exception):
    """Base exception for media validation and processing failures."""
    def __init__(self, message: str, error_code: str = "MEDIA_ERROR", details: Optional[Dict[str, Any]] = None):
        super().__init__(message)
        self.message = message
        self.error_code = error_code
        self.details = details or {}


class UnsupportedMediaFormatError(MediaValidationError):
    def __init__(self, ext: str):
        super().__init__(
            f"Unsupported file format '{ext}'. Supported formats: Video (.mp4, .webm), Audio (.mp3, .wav, .m4a), Transcripts (.txt, .json, .srt, .vtt).",
            error_code="UNSUPPORTED_FORMAT",
            details={"extension": ext, "supported": list(ALL_SUPPORTED_FORMATS)},
        )


class CorruptMediaError(MediaValidationError):
    def __init__(self, message: str = "Media file is empty or corrupted."):
        super().__init__(message, error_code="CORRUPT_MEDIA_FILE")


class NoAudioStreamError(MediaValidationError):
    def __init__(self, message: str = "No valid audio track found in the uploaded media file."):
        super().__init__(message, error_code="NO_AUDIO_STREAM")


class SpeechToTextAdapter:
    """Pretrained Whisper STT and media adapter converting media files into timestamped transcripts."""

    def __init__(self, model_name: str = "openai/whisper-tiny"):
        self.model_name = model_name
        self._processor = None
        self._model = None
        self._ffmpeg_exe = self._locate_ffmpeg()

    def _locate_ffmpeg(self) -> Optional[str]:
        """Locate ffmpeg binary via imageio-ffmpeg or system PATH."""
        try:
            import imageio_ffmpeg
            exe = imageio_ffmpeg.get_ffmpeg_exe()
            if exe and os.path.exists(exe):
                return exe
        except Exception as exc:
            logger.debug("imageio_ffmpeg lookup error: %s", exc)

        import shutil
        sys_exe = shutil.which("ffmpeg")
        if sys_exe:
            return sys_exe
        return None

    def _ensure_whisper_loaded(self) -> Tuple[Any, Any]:
        """Lazy-load the pretrained Whisper model and processor."""
        if self._processor is not None and self._model is not None:
            return self._processor, self._model

        try:
            import torch
            from transformers import WhisperProcessor, WhisperForConditionalGeneration
            logger.info("Loading pretrained Whisper model '%s'...", self.model_name)
            self._processor = WhisperProcessor.from_pretrained(self.model_name)
            self._model = WhisperForConditionalGeneration.from_pretrained(self.model_name)
            self._model.eval()
            logger.info("Pretrained Whisper model '%s' successfully loaded.", self.model_name)
            return self._processor, self._model
        except Exception as exc:
            logger.error("Failed to load pretrained Whisper model '%s': %s", self.model_name, exc)
            raise MediaValidationError(
                f"Failed to initialize Whisper speech recognition engine: {exc}",
                error_code="STT_MODEL_INIT_ERROR",
            )

    def validate_file(self, file_path: str | Path) -> Path:
        """Validate that file exists, has content, and has a supported extension."""
        p = Path(file_path)
        if not p.exists():
            raise MediaValidationError(f"File '{file_path}' does not exist.", error_code="FILE_NOT_FOUND")

        size = p.stat().st_size
        if size == 0:
            raise CorruptMediaError(f"Media file '{p.name}' is empty (0 bytes).")

        ext = p.suffix.lower()
        if ext not in ALL_SUPPORTED_FORMATS:
            raise UnsupportedMediaFormatError(ext)

        return p

    def extract_audio_to_wav(self, media_path: Path, output_wav_path: Optional[Path] = None) -> Path:
        """Extract or transcode audio track to 16kHz mono WAV PCM using FFmpeg."""
        if not self._ffmpeg_exe:
            raise MediaValidationError(
                "FFmpeg executable not available. Cannot process video or compressed audio.",
                error_code="FFMPEG_NOT_FOUND",
            )

        if output_wav_path is None:
            temp_file = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
            output_wav_path = Path(temp_file.name)
            temp_file.close()

        cmd = [
            self._ffmpeg_exe,
            "-y",
            "-i", str(media_path),
            "-vn",
            "-acodec", "pcm_s16le",
            "-ar", "16000",
            "-ac", "1",
            "-f", "wav",
            str(output_wav_path),
        ]

        try:
            result = subprocess.run(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                check=False,
            )
        except Exception as exc:
            raise MediaValidationError(f"Failed to execute FFmpeg: {exc}", error_code="FFMPEG_EXEC_ERROR")

        if result.returncode != 0:
            stderr = result.stderr or ""
            if "does not contain any stream" in stderr or "Output file is empty" in stderr or "no audio stream" in stderr.lower():
                raise NoAudioStreamError(f"Media file '{media_path.name}' contains no valid audio stream.")
            if "invalid data found" in stderr.lower():
                raise CorruptMediaError(f"Media file '{media_path.name}' is corrupt or unreadable.")
            raise MediaValidationError(
                f"FFmpeg audio extraction failed: {stderr[-300:].strip()}",
                error_code="FFMPEG_FAILED",
            )

        if not output_wav_path.exists() or output_wav_path.stat().st_size < 100:
            raise NoAudioStreamError(f"Media file '{media_path.name}' yielded no audio data.")

        return output_wav_path

    def transcribe_wav(
        self,
        wav_path: Path,
        speaker: str = "Speaker",
        meeting_id: str = "M_AUDIO",
    ) -> List[Dict[str, Any]]:
        """Transcribe 16kHz mono WAV file using pretrained Whisper model with energy-based chunking."""
        processor, model = self._ensure_whisper_loaded()

        with wave.open(str(wav_path), "rb") as wf:
            channels = wf.getnchannels()
            sample_width = wf.getsampwidth()
            framerate = wf.getframerate()
            num_frames = wf.getnframes()
            raw_data = wf.readframes(num_frames)

        if num_frames == 0 or len(raw_data) == 0:
            raise NoAudioStreamError("Audio file contains zero audio frames.")

        # Convert raw audio bytes to float32 normalized between -1.0 and 1.0
        audio_np = np.frombuffer(raw_data, dtype=np.int16).astype(np.float32) / 32768.0

        total_duration_sec = len(audio_np) / framerate
        if total_duration_sec < 0.2:
            raise NoAudioStreamError("Audio duration is too short for speech transcription (< 0.2s).")

        # Energy-based Voice Activity Detection (VAD) & speech turn segmentation
        # Frame size = 25ms, hop = 10ms
        frame_len = int(framerate * 0.025)
        hop_len = int(framerate * 0.010)
        num_windows = (len(audio_np) - frame_len) // hop_len

        rms_energy = np.zeros(max(1, num_windows), dtype=np.float32)
        for i in range(num_windows):
            start = i * hop_len
            frame = audio_np[start : start + frame_len]
            rms_energy[i] = np.sqrt(np.mean(frame**2) + 1e-12)

        energy_threshold = max(0.005, float(np.percentile(rms_energy, 40)) * 0.8)

        # Detect speech bursts: split on pauses > 0.6 seconds or chunk limit 25s
        min_silence_frames = int(0.60 / 0.010)
        max_chunk_samples = int(framerate * 25.0)

        chunks: List[Tuple[int, int]] = []
        in_speech = False
        speech_start = 0
        silence_count = 0

        for i, energy in enumerate(rms_energy):
            curr_sample = i * hop_len
            if energy >= energy_threshold:
                if not in_speech:
                    in_speech = True
                    speech_start = max(0, curr_sample - int(framerate * 0.1))
                silence_count = 0
            else:
                if in_speech:
                    silence_count += 1
                    if silence_count >= min_silence_frames or (curr_sample - speech_start) >= max_chunk_samples:
                        speech_end = min(len(audio_np), curr_sample + int(framerate * 0.1))
                        if (speech_end - speech_start) >= int(framerate * 0.5):
                            chunks.append((speech_start, speech_end))
                        in_speech = False
                        silence_count = 0

        if in_speech:
            speech_end = len(audio_np)
            if (speech_end - speech_start) >= int(framerate * 0.5):
                chunks.append((speech_start, speech_end))

        # Fallback: if VAD found no distinct bursts (e.g., continuous low speech or clean background)
        if not chunks:
            chunk_size = int(framerate * 15.0)
            for s in range(0, len(audio_np), chunk_size):
                e = min(len(audio_np), s + chunk_size)
                if (e - s) >= int(framerate * 0.5):
                    chunks.append((s, e))

        segments: List[Dict[str, Any]] = []
        speaker_turn_id = 1

        for idx, (s_idx, e_idx) in enumerate(chunks):
            chunk_audio = audio_np[s_idx:e_idx]
            start_sec = s_idx / framerate
            end_sec = e_idx / framerate

            # Whisper feature extraction
            input_features = processor(
                chunk_audio,
                sampling_rate=16000,
                return_tensors="pt",
            ).input_features

            import torch
            with torch.no_grad():
                predicted_ids = model.generate(
                    input_features,
                    language="en",
                    task="transcribe",
                )
            text_transcribed = processor.batch_decode(
                predicted_ids,
                skip_special_tokens=True,
            )[0].strip()

            # Ignore empty or pure noise transcription
            if not text_transcribed or len(text_transcribed) < 2:
                continue

            mins = int(start_sec // 60)
            secs = int(start_sec % 60)
            timestamp_str = f"{mins:02d}:{secs:02d}"

            # Alternate speaker attribution based on conversational pauses (> 1.5s)
            if idx > 0 and (start_sec - (chunks[idx - 1][1] / framerate)) > 1.5:
                speaker_turn_id = 2 if speaker_turn_id == 1 else 1

            assigned_speaker = speaker if speaker != "Speaker" else f"Speaker {speaker_turn_id}"

            segments.append({
                "segment_id": f"{meeting_id}-seg-{len(segments)+1:03d}",
                "speaker": assigned_speaker,
                "timestamp": timestamp_str,
                "start_time": timestamp_str,
                "end_time": f"{int(end_sec//60):02d}:{int(end_sec%60):02d}",
                "text": text_transcribed,
            })

        if not segments:
            raise MediaValidationError(
                "Speech recognition completed but detected no intelligible spoken words in the audio.",
                error_code="NO_SPEECH_DETECTED",
            )

        return segments

    def parse_transcript_file(
        self,
        transcript_path: Path,
        meeting_id: str = "MTG-TRANSCRIPT",
    ) -> List[Dict[str, Any]]:
        """Parse real transcript files (.txt, .json, .srt, .vtt) into structured segments."""
        ext = transcript_path.suffix.lower()

        try:
            content = transcript_path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            content = transcript_path.read_text(encoding="latin-1")

        if not content.strip():
            raise CorruptMediaError(f"Transcript file '{transcript_path.name}' is empty.")

        segments: List[Dict[str, Any]] = []

        if ext == ".json":
            try:
                data = json.loads(content)
            except Exception as exc:
                raise MediaValidationError(f"Invalid JSON transcript: {exc}", error_code="INVALID_JSON")

            raw_list = data if isinstance(data, list) else data.get("transcript", data.get("segments", []))
            if not isinstance(raw_list, list):
                raise MediaValidationError("JSON transcript must be a list of segment objects.", error_code="INVALID_JSON_SHAPE")

            for idx, item in enumerate(raw_list):
                if not isinstance(item, dict):
                    continue
                text = item.get("text", "").strip()
                if not text:
                    continue
                ts = item.get("timestamp") or item.get("start_time") or f"00:{idx:02d}"
                spk = item.get("speaker") or "Not identified"
                segments.append({
                    "segment_id": item.get("segment_id") or f"{meeting_id}-seg-{idx+1:03d}",
                    "speaker": spk,
                    "timestamp": ts,
                    "start_time": ts,
                    "text": text,
                })

        elif ext == ".srt":
            # SRT blocks: Index \n 00:01:20,000 --> 00:01:25,000 \n [Speaker:] text
            blocks = re.split(r"\n\s*\n", content.strip())
            for idx, block in enumerate(blocks):
                lines = [l.strip() for l in block.split("\n") if l.strip()]
                if len(lines) < 2:
                    continue
                time_line = lines[1] if re.search(r"-->", lines[1]) else (lines[0] if re.search(r"-->", lines[0]) else "")
                if not time_line:
                    continue
                ts_match = re.search(r"(\d{2}):(\d{2}):(\d{2})", time_line)
                ts = ts_match.group(0) if ts_match else "00:00:00"

                text_lines = lines[2:] if time_line == lines[1] else lines[1:]
                full_text = " ".join(text_lines).strip()

                spk = "Not identified"
                spk_match = re.match(r"^([A-Z][a-zA-Z\s]{1,20}):\s*(.*)$", full_text)
                if spk_match:
                    spk = spk_match.group(1).strip()
                    full_text = spk_match.group(2).strip()

                if full_text:
                    segments.append({
                        "segment_id": f"{meeting_id}-srt-{idx+1:03d}",
                        "speaker": spk,
                        "timestamp": ts,
                        "start_time": ts,
                        "text": full_text,
                    })

        elif ext == ".vtt":
            # WEBVTT format
            lines = (content.strip() + "\n\n").split("\n")
            block_lines: List[str] = []
            for line in lines:
                l = line.strip()
                if l.startswith("WEBVTT") or l.startswith("NOTE"):
                    continue
                if not l:
                    if block_lines:
                        # parse block
                        time_line = next((b for b in block_lines if "-->" in b), None)
                        text_parts = [b for b in block_lines if "-->" not in b and not b.isdigit()]
                        if time_line and text_parts:
                            ts_match = re.search(r"(\d{2}):(\d{2}):(\d{2})", time_line) or re.search(r"(\d{2}):(\d{2})", time_line)
                            ts = ts_match.group(0) if ts_match else "00:00"
                            full_text = " ".join(text_parts).strip()
                            spk = "Not identified"
                            v_match = re.search(r"<v\s+([^>]+)>(?:(.*?)</v>|(.*))", full_text)
                            if v_match:
                                spk = v_match.group(1).strip()
                                full_text = (v_match.group(2) or v_match.group(3) or "").strip()
                            else:
                                spk_match = re.match(r"^([A-Z][a-zA-Z\s]{1,20}):\s*(.*)$", full_text)
                                if spk_match:
                                    spk = spk_match.group(1).strip()
                                    full_text = spk_match.group(2).strip()
                            if full_text:
                                segments.append({
                                    "segment_id": f"{meeting_id}-vtt-{len(segments)+1:03d}",
                                    "speaker": spk,
                                    "timestamp": ts,
                                    "start_time": ts,
                                    "text": full_text,
                                })
                        block_lines = []
                else:
                    block_lines.append(l)

        elif ext == ".txt":
            # Parse TXT: lines with "[00:01] Speaker: Utterance" or "Speaker: Utterance" or plain text
            lines = [l.strip() for l in content.split("\n") if l.strip()]
            for idx, line in enumerate(lines):
                ts = f"00:{idx:02d}"
                spk = "Not identified"
                text = line

                # [00:01:15] Speaker: text or [01:15] Speaker: text
                time_spk_match = re.match(r"^\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*(?:([A-Za-z\s]+?):\s*)?(.*)$", line)
                if time_spk_match:
                    ts = time_spk_match.group(1)
                    if time_spk_match.group(2):
                        spk = time_spk_match.group(2).strip()
                    text = time_spk_match.group(3).strip()
                else:
                    spk_match = re.match(r"^([A-Z][a-zA-Z\s]{1,20}):\s*(.*)$", line)
                    if spk_match:
                        spk = spk_match.group(1).strip()
                        text = spk_match.group(2).strip()

                if text:
                    segments.append({
                        "segment_id": f"{meeting_id}-txt-{idx+1:03d}",
                        "speaker": spk,
                        "timestamp": ts,
                        "start_time": ts,
                        "text": text,
                    })

        if not segments:
            raise MediaValidationError(
                f"Transcript file '{transcript_path.name}' contained no extractable dialogue segments.",
                error_code="EMPTY_TRANSCRIPT",
            )

        return segments

    def transcribe_audio(
        self,
        audio_path_or_bytes: str | Path | bytes,
        speaker: str = "Speaker",
        meeting_id: str = "M_AUDIO",
        reference_date: Optional[str] = None,
        file_type: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """
        Unified entrypoint to process an uploaded meeting file or content:
        - If video/audio: validate, extract audio track via FFmpeg, transcribe via Whisper STT.
        - If transcript (.txt, .json, .srt, .vtt): parse segments.
        - Accepts file paths (str/Path), raw string transcript content, or raw media bytes.
        - Never falls back to fabricated text. Raises descriptive MediaValidationError on error.
        """
        normalized_ext = None
        if file_type is not None:
            normalized_ext = file_type.lower() if file_type.startswith(".") else f".{file_type.lower()}"
            if normalized_ext not in ALL_SUPPORTED_FORMATS:
                raise UnsupportedMediaFormatError(normalized_ext)

        # 1. Handle in-memory bytes
        if isinstance(audio_path_or_bytes, bytes):
            if len(audio_path_or_bytes) == 0:
                raise CorruptMediaError("Media content is empty (0 bytes).")
            if normalized_ext is None:
                normalized_ext = ".wav"

            if normalized_ext in SUPPORTED_TRANSCRIPT_FORMATS:
                try:
                    content = audio_path_or_bytes.decode("utf-8")
                except UnicodeDecodeError:
                    content = audio_path_or_bytes.decode("latin-1")
                with tempfile.NamedTemporaryFile(suffix=normalized_ext, mode="w", encoding="utf-8", delete=False) as tf:
                    tf.write(content)
                    temp_path = Path(tf.name)
                try:
                    return self.parse_transcript_file(temp_path, meeting_id=meeting_id)
                finally:
                    if temp_path.exists():
                        try:
                            os.unlink(temp_path)
                        except Exception:
                            pass
            else:
                with tempfile.NamedTemporaryFile(suffix=normalized_ext, mode="wb", delete=False) as tf:
                    tf.write(audio_path_or_bytes)
                    temp_path = Path(tf.name)
                try:
                    path = self.validate_file(temp_path)
                    ext = path.suffix.lower()
                    if ext == ".wav":
                        return self.transcribe_wav(path, speaker=speaker, meeting_id=meeting_id)
                    temp_wav = None
                    try:
                        temp_wav = self.extract_audio_to_wav(path)
                        return self.transcribe_wav(temp_wav, speaker=speaker, meeting_id=meeting_id)
                    finally:
                        if temp_wav and temp_wav.exists():
                            try:
                                os.unlink(temp_wav)
                            except Exception:
                                pass
                finally:
                    if temp_path.exists():
                        try:
                            os.unlink(temp_path)
                        except Exception:
                            pass

        # 2. Handle str or Path
        p = Path(audio_path_or_bytes)
        if p.exists() and p.is_file():
            path = self.validate_file(p)
            ext = path.suffix.lower()

            if ext in SUPPORTED_TRANSCRIPT_FORMATS:
                return self.parse_transcript_file(path, meeting_id=meeting_id)

            temp_wav = None
            try:
                temp_wav = self.extract_audio_to_wav(path)
                return self.transcribe_wav(temp_wav, speaker=speaker, meeting_id=meeting_id)
            finally:
                if temp_wav and temp_wav.exists():
                    try:
                        os.unlink(temp_wav)
                    except Exception:
                        pass
        else:
            # Raw string content (e.g. transcript text / json)
            content_str = str(audio_path_or_bytes)
            if not content_str.strip():
                raise CorruptMediaError("Transcript content is empty.")
            if normalized_ext is None:
                if content_str.strip().startswith(("{", "[")):
                    normalized_ext = ".json"
                else:
                    normalized_ext = ".txt"
            if normalized_ext not in ALL_SUPPORTED_FORMATS:
                raise UnsupportedMediaFormatError(normalized_ext)

            with tempfile.NamedTemporaryFile(suffix=normalized_ext, mode="w", encoding="utf-8", delete=False) as tf:
                tf.write(content_str)
                temp_path = Path(tf.name)
            try:
                return self.parse_transcript_file(temp_path, meeting_id=meeting_id)
            finally:
                if temp_path.exists():
                    try:
                        os.unlink(temp_path)
                    except Exception:
                        pass
