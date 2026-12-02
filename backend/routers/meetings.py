from ml_client import process_meeting
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from neo4j import Session as Neo4jSession
from typing import List, Optional

from database import get_db
from neo4j_db import get_neo4j_session
from models import sql_models
from schemas import pydantic_schemas

router = APIRouter()

@router.post("/", response_model=pydantic_schemas.MeetingResponse)
def create_meeting(
    meeting: pydantic_schemas.MeetingCreate,
    db: Session = Depends(get_db),
    neo4j_db: Neo4jSession = Depends(get_neo4j_session)
):
    db_meeting = sql_models.Meeting(
        project_id=meeting.project_id,
        title=meeting.title,
        transcript=meeting.transcript,
        audio_url=meeting.audio_url
    )
    db.add(db_meeting)
    db.commit()
    db.refresh(db_meeting)

    # Sync Meeting node to Neo4j Knowledge Graph
    query = """
    MERGE (m:Meeting {id: $meeting_id})
    SET m.title = $title, m.date = datetime()
    """
    neo4j_db.run(query, meeting_id=db_meeting.id, title=db_meeting.title)

    return db_meeting

@router.get("/", response_model=List[pydantic_schemas.MeetingResponse])
def list_meetings(project_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(sql_models.Meeting)
    if project_id:
        query = query.filter(sql_models.Meeting.project_id == project_id)
    return query.all()

@router.get("/{meeting_id}", response_model=pydantic_schemas.MeetingResponse)
def get_meeting(meeting_id: int, db: Session = Depends(get_db)):
    meeting = db.query(sql_models.Meeting).filter(sql_models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return meeting

@router.post("/{meeting_id}/process")
def process_existing_meeting(
    meeting_id: int,
    db: Session = Depends(get_db)
):
    meeting = (
        db.query(sql_models.Meeting)
        .filter(sql_models.Meeting.id == meeting_id)
        .first()
    )

    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    if not meeting.transcript:
        raise HTTPException(status_code=400, detail="Meeting transcript is empty")

    payload = {
        "meeting_id": str(meeting.id),
        "meeting_title": meeting.title,
        "reference_date": meeting.date.strftime("%Y-%m-%d"),
        "transcript": [
            {
                "speaker": "Speaker",
                "text": meeting.transcript
            }
        ],
        "metadata": {
            "project_id": meeting.project_id
        }
    }

    try:
        result = process_meeting(payload)
        return {
            "success": True,
            "message": "Meeting processed by AI successfully",
            "meeting_id": meeting.id,
            "analysis": result
        }
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
