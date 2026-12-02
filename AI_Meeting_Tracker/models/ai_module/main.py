"""
FastAPI REST API Server for AI Meeting Action Tracker.

Provides unified endpoints supporting both:
- AI/ML endpoints: /health, /ai/meetings/..., /ai/tasks/..., /ai/risks, /ai/contradictions, /ai/graph
- Standard Integration routes: /api/v1/meetings/..., /api/v1/tasks/..., /api/v1/projects/...

Supports:
- Multipart video (.mp4, .webm), audio (.mp3, .wav, .m4a), and transcript (.txt, .json, .srt, .vtt) upload
- Pretrained Whisper Speech-to-Text & Diarization
- Multi-Agent task, owner, deadline, decision, and blocker extraction
- Cross-meeting entity resolution and temporal state tracking
- Human review confirmation persistence into persistent memory
- Neo4j-compatible Knowledge Graph payload generation
- Real-time incremental streaming and live meeting chunking
"""

from __future__ import annotations
import logging
import os
from pathlib import Path
import shutil
import tempfile
from typing import Any, Dict, List, Optional

from fastapi import (
    FastAPI,
    File,
    Form,
    HTTPException,
    Path as APIPath,
    Query,
    UploadFile,
    status,
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ai_module.service import MeetingTrackerService
from ai_module.audio_adapter import MediaValidationError

logger = logging.getLogger("ai_meeting_action_tracker.api")

app = FastAPI(
    title="AI Meeting Action Tracker API",
    description="Multi-Agent Meeting Intelligence System with Cross-Meeting Task Entity Resolution and Dependency-Aware Risk Assessment",
    version="1.0.0",
)

# Enable CORS for local Vite dev server and external clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

service = MeetingTrackerService()


# --- Request Schemas ---

class TranscriptChunkRequest(BaseModel):
    speaker: str = Field(..., example="Rahul")
    timestamp: str = Field("00:00:00", example="00:15:30")
    text: str = Field(..., example="The login module is around 50 percent completed.")
    segment_id: Optional[str] = Field(None, example="seg-001")
    reference_date: Optional[str] = Field(None, example="2026-09-17")


class TranscriptSegment(BaseModel):
    segment_id: Optional[str] = Field(None, example="seg-001")
    speaker: str = Field("Unknown", example="Rahul")
    start_time: Optional[str] = Field("00:00:00", example="00:02:15")
    timestamp: Optional[str] = Field("00:00:00", example="00:02:15")
    text: str = Field(..., example="Rahul will develop the login module.")


class FullMeetingRequest(BaseModel):
    meeting_id: str = Field(..., example="M001")
    meeting_title: Optional[str] = Field(None, example="Sprint Kickoff Sync")
    reference_date: str = Field("2026-09-17", example="2026-09-17")
    transcript: List[TranscriptSegment]
    metadata: Optional[Dict[str, Any]] = None


class AudioMeetingRequest(BaseModel):
    meeting_id: str = Field(..., example="M001_AUDIO")
    audio_path: str = Field(..., example="samples/meeting1.wav")
    speaker: str = Field("Speaker", example="Rahul")
    reference_date: Optional[str] = Field("2026-09-17", example="2026-09-17")
    metadata: Optional[Dict[str, Any]] = None


class FinalizeMeetingRequest(BaseModel):
    reference_date: Optional[str] = Field(None, example="2026-09-17")


class CommitExtractionsRequest(BaseModel):
    confirmed_tasks: Optional[List[Dict[str, Any]]] = None
    approved_tasks: Optional[List[Dict[str, Any]]] = None
    approved_decisions: Optional[List[str]] = None
    notes: Optional[str] = None


# --- Health & Diagnostic Endpoints ---

@app.get("/health", tags=["Health"])
def health_check() -> Dict[str, str]:
    return {"status": "healthy", "service": "AI Meeting Action Tracker Engine"}


# --- Media Upload & Processing Endpoints ---

@app.post("/api/v1/meetings/upload", tags=["Media Upload"])
@app.post("/ai/meetings/upload", tags=["Media Upload"])
async def upload_meeting_media(
    file: UploadFile = File(..., description="Uploaded video (.mp4, .webm), audio (.mp3, .wav, .m4a), or transcript (.txt, .json, .srt, .vtt)"),
    meeting_title: Optional[str] = Form(None),
    meeting_date: Optional[str] = Form(None),
    speaker: Optional[str] = Form("Speaker"),
    meeting_id: Optional[str] = Form(None),
    reference_date: Optional[str] = Form(None),
) -> Dict[str, Any]:
    """
    Receive real meeting recordings or transcripts, extract audio via FFmpeg,
    transcribe using pretrained Whisper STT, and run full multi-agent task intelligence.
    """
    filename = file.filename or "uploaded_media.wav"
    suffix = Path(filename).suffix.lower()

    # Save uploaded bytes to a safe temporary file
    temp_dir = tempfile.mkdtemp(prefix="meeting_upload_")
    temp_path = Path(temp_dir) / filename

    try:
        with open(temp_path, "wb") as f_out:
            shutil.copyfileobj(file.file, f_out)

        m_id = meeting_id or f"MTG-{int(os.path.getmtime(temp_path)) % 10000:04d}"
        today = reference_date or meeting_date or "2026-09-17"
        title = meeting_title or Path(filename).stem.replace("_", " ").title()

        logger.info("Processing uploaded meeting file '%s' (Meeting ID: %s)", filename, m_id)

        # Process through real media pipeline
        analysis_result = service.process_audio_meeting(
            meeting_id=m_id,
            audio_path_or_bytes=temp_path,
            speaker=speaker or "Speaker",
            reference_date=today,
            metadata={"meeting_title": title, "filename": filename},
        )

        if analysis_result.get("status") == "error":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=analysis_result,
            )

        return {
            "status": "success",
            "success": True,
            "message": f"File '{filename}' successfully processed by Multi-Agent AI pipeline.",
            "meeting_id": m_id,
            "analysis": analysis_result,
        }

    except MediaValidationError as mve:
        logger.warning("Media validation error on '%s': %s", filename, mve)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "status": "error",
                "error_code": mve.error_code,
                "message": mve.message,
                "details": mve.details,
            },
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Unexpected failure processing upload '%s': %s", filename, exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "status": "error",
                "error_code": "INTERNAL_UPLOAD_ERROR",
                "message": str(exc),
            },
        )
    finally:
        try:
            shutil.rmtree(temp_dir, ignore_errors=True)
        except Exception:
            pass


@app.post("/ai/meetings/process", tags=["Meetings"])
@app.post("/api/v1/meetings/{meeting_id}/process", tags=["Meetings"])
def process_full_meeting(
    req: Optional[FullMeetingRequest] = None,
    meeting_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Process an entire meeting transcript in batch mode or trigger AI processing for an ID."""
    if req is not None:
        transcript_dicts = [seg.dict() for seg in req.transcript]
        m_id = req.meeting_id
        ref_date = req.reference_date
        meta = req.metadata or {}
        if req.meeting_title:
            meta["meeting_title"] = req.meeting_title
        result = service.process_meeting(
            meeting_id=m_id,
            transcript=transcript_dicts,
            reference_date=ref_date,
            metadata=meta,
        )
        if result.get("status") == "error":
            raise HTTPException(status_code=400, detail=result)
        return result

    # When called as POST /api/v1/meetings/:id/process
    if meeting_id:
        analysis = service.get_meeting_analysis(meeting_id)
        return {
            "success": True,
            "message": f"Multi-Agent AI analysis complete for meeting {meeting_id}.",
            "meeting_id": meeting_id,
            "analysis": analysis,
        }

    raise HTTPException(status_code=400, detail="Missing meeting processing parameters.")


@app.get("/api/v1/meetings/{meeting_id}/analysis", tags=["Meetings"])
@app.get("/ai/meetings/{meeting_id}/analysis", tags=["Meetings"])
def get_meeting_analysis_route(
    meeting_id: str = APIPath(..., description="Unique meeting ID"),
) -> Dict[str, Any]:
    """Retrieve structured review payload for MeetingAnalysisResultsView."""
    return service.get_meeting_analysis(meeting_id)


@app.post("/api/v1/meetings/{meeting_id}/commit", tags=["Human Review & Commit"])
@app.post("/api/v1/meetings/{meeting_id}/commit-graph", tags=["Human Review & Commit"])
@app.post("/ai/meetings/{meeting_id}/commit-graph", tags=["Human Review & Commit"])
def commit_meeting_extractions_route(
    meeting_id: str = APIPath(..., description="Unique meeting ID"),
    req: Optional[CommitExtractionsRequest] = None,
) -> Dict[str, Any]:
    """Commit verified human review extractions into canonical task memory and knowledge graph."""
    confirmed_tasks = (req.confirmed_tasks or req.approved_tasks) if req else None
    return service.commit_meeting_extractions(meeting_id, confirmed_tasks=confirmed_tasks)


# --- Meetings Catalog Endpoints ---

@app.get("/api/v1/meetings", tags=["Meetings Catalog"])
@app.get("/ai/meetings", tags=["Meetings Catalog"])
def get_all_meetings_catalog() -> List[Dict[str, Any]]:
    """Retrieve all recorded meetings conforming to the frontend Meeting interface."""
    return service.get_all_meetings()


@app.get("/api/v1/meetings/{meeting_id}", tags=["Meetings Catalog"])
def get_single_meeting_catalog(
    meeting_id: str = APIPath(..., description="Meeting ID"),
) -> Dict[str, Any]:
    """Retrieve details of a single meeting."""
    m = service.get_meeting(meeting_id)
    if not m:
        raise HTTPException(status_code=404, detail=f"Meeting '{meeting_id}' not found.")
    return m


# --- Streaming & Incremental Live Meeting Endpoints ---

@app.post("/ai/meetings/{meeting_id}/chunks", tags=["Streaming"])
def stream_transcript_chunk(
    meeting_id: str = APIPath(..., description="Unique meeting ID"),
    chunk: TranscriptChunkRequest = ...,
) -> Dict[str, Any]:
    """Stream a single transcript chunk incrementally during a live meeting."""
    result = service.process_transcript_chunk(
        meeting_id=meeting_id,
        speaker=chunk.speaker,
        timestamp=chunk.timestamp,
        text=chunk.text,
        segment_id=chunk.segment_id,
        reference_date=chunk.reference_date,
    )
    if result.get("status") == "error":
        raise HTTPException(status_code=400, detail=result)
    return result


@app.post("/ai/meetings/{meeting_id}/finalize", tags=["Streaming"])
def finalize_meeting_route(
    meeting_id: str = APIPath(..., description="Unique meeting ID"),
    req: Optional[FinalizeMeetingRequest] = None,
) -> Dict[str, Any]:
    """Finalize meeting after streaming chunks to build global graph and risks."""
    ref_date = req.reference_date if req else None
    return service.finalize_meeting(meeting_id=meeting_id, reference_date=ref_date)


# --- Canonical Tasks Endpoints ---

@app.get("/api/v1/tasks", tags=["Tasks"])
@app.get("/ai/tasks", tags=["Tasks"])
def get_all_tasks() -> List[Dict[str, Any]]:
    """Retrieve all current persistent task entities across all meetings."""
    return service.get_current_tasks()


@app.get("/api/v1/tasks/{task_id}", tags=["Tasks"])
@app.get("/ai/tasks/{task_id}", tags=["Tasks"])
def get_task_by_id(task_id: str = APIPath(..., description="Task ID (e.g., T001)")) -> Dict[str, Any]:
    """Retrieve full details of a specific canonical task entity."""
    task = service.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail=f"Task '{task_id}' not found.")
    return task


@app.get("/api/v1/tasks/{task_id}/history", tags=["Tasks"])
@app.get("/ai/tasks/{task_id}/timeline", tags=["Tasks"])
def get_task_timeline(task_id: str = APIPath(..., description="Task ID")) -> List[Dict[str, Any]]:
    """Retrieve chronological evidence-aware state transition timeline for a task."""
    timeline = service.get_task_history(task_id)
    if not timeline:
        # Return initial extraction timeline if exists
        task = service.get_task(task_id)
        if task:
            return [{
                "history_id": f"HIS-{task_id}-init",
                "task_id": task_id,
                "task_name": task.get("task_name", "Task"),
                "meeting_id": task.get("meeting_id", "MTG-001"),
                "meeting_date": task.get("meeting_date", "2026-09-17"),
                "previous_status": None,
                "new_status": task.get("status", "Assigned"),
                "update_description": "Task extracted from meeting dialogue.",
                "updated_by": "Multi-Agent AI Extractor",
            }]
        raise HTTPException(status_code=404, detail=f"No timeline history found for task '{task_id}'.")
    return timeline


@app.get("/ai/tasks/{task_id}/evidence", tags=["Tasks"])
def get_task_evidence(task_id: str = APIPath(..., description="Task ID")) -> List[Dict[str, Any]]:
    """Retrieve raw evidence records backing a task's state changes."""
    return service.get_task_evidence(task_id)


# --- Knowledge Graph Endpoints ---

@app.get("/api/v1/projects/{project_id}/knowledge-graph", tags=["Knowledge Graph"])
@app.get("/api/v1/projects/{project_id}/graph", tags=["Knowledge Graph"])
@app.get("/ai/graph", tags=["Knowledge Graph"])
def get_knowledge_graph_route(
    project_id: str = "PRJ-USER",
) -> Dict[str, Any]:
    """Retrieve Neo4j-compatible Knowledge Graph representation of projects, meetings, tasks, and owners."""
    return service.get_knowledge_graph(project_id=project_id)


@app.post("/api/v1/projects/{project_id}/sync-graph", tags=["Knowledge Graph"])
@app.post("/ai/graph/sync", tags=["Knowledge Graph"])
def sync_knowledge_graph_route(
    project_id: str = "PRJ-USER",
) -> Dict[str, Any]:
    """Sync Knowledge Graph to live Neo4j instance or generate Cypher seed script."""
    return service.sync_knowledge_graph_to_neo4j(project_id=project_id)


# --- Intelligence, Risk, & Graph Endpoints ---

@app.get("/ai/dependencies", tags=["Graph & Risk"])
def get_dependencies() -> Dict[str, Any]:
    """Retrieve the directed dependency graph of all tasks."""
    return service.get_dependencies()


@app.get("/ai/risks", tags=["Graph & Risk"])
def get_risks(current_date: Optional[str] = Query(None, examples=["2026-09-17"])) -> List[Dict[str, Any]]:
    """Retrieve dependency risk assessment and overdue task flags."""
    return service.get_risks(current_date=current_date)


@app.get("/ai/contradictions", tags=["Intelligence"])
def get_contradictions() -> List[Dict[str, Any]]:
    """Retrieve cross-meeting state contradictions requiring manager review."""
    return service.get_contradictions()


@app.get("/ai/summary", tags=["Intelligence"])
def get_manager_summary() -> Dict[str, Any]:
    """Retrieve executive summary of risks, stalled tasks, and blockers."""
    return service.get_manager_summary()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("ai_module.main:app", host="127.0.0.1", port=8000, reload=True)
