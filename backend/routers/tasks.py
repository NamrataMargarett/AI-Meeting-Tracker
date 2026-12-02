from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from neo4j import Session as Neo4jSession
import sys
import os

# Add the parent directory to the path so we can import root modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import get_db
from neo4j_db import get_neo4j_session  # Imported exactly like in meetings.py
from models import sql_models
from schemas import pydantic_schemas

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])

@router.post("/", response_model=pydantic_schemas.TaskResponse)
def create_task(
    task: pydantic_schemas.TaskCreate, 
    db: Session = Depends(get_db),
    neo4j_db: Neo4jSession = Depends(get_neo4j_session)  # Added dependency here
):
    # 1. Verify that the referenced meeting exists in SQLAlchemy
    db_meeting = db.query(sql_models.Meeting).filter(sql_models.Meeting.id == task.meeting_id).first()
    if not db_meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    # 2. Verify that the owner user exists in SQLAlchemy
    db_user = db.query(sql_models.User).filter(sql_models.User.id == task.owner_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="Owner user not found")

    # 3. Save the Task in SQLAlchemy
    db_task = sql_models.Task(
        meeting_id=task.meeting_id,
        owner_id=task.owner_id,
        title=task.title,
        description=task.description,
        status=task.status,
        deadline=task.deadline
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)

    # 4. Synchronize / Map the relationship in Neo4j Aura graph
    try:
        query = """
        MERGE (m:Meeting {id: $meeting_id})
        MERGE (u:User {id: $owner_id})
        CREATE (t:Task {id: $task_id, title: $title, status: $status})
        MERGE (m)-[:HAS_TASK]->(t)
        MERGE (u)-[:ASSIGNED_TO]->(t)
        """
        neo4j_db.run(
            query,
            meeting_id=db_task.meeting_id,
            owner_id=db_task.owner_id,
            task_id=db_task.id,
            title=db_task.title,
            status=db_task.status
        )
    except Exception as e:
        print(f"Neo4j Sync Warning: {e}")

    return db_task

@router.patch("/{task_id}/status", response_model=pydantic_schemas.TaskResponse)
def update_task_status(
    task_id: int, 
    status_update: pydantic_schemas.TaskUpdate, 
    db: Session = Depends(get_db),
    neo4j_db: Neo4jSession = Depends(get_neo4j_session)  # Added dependency here
):
    # Fetch existing task from SQL DB
    db_task = db.query(sql_models.Task).filter(sql_models.Task.id == task_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    old_status = db_task.status
    new_status = status_update.status

    if new_status and old_status != new_status:
        # 1. Update Relational DB and log to TaskHistory
        db_task.status = new_status
        history_entry = sql_models.TaskHistory(
            task_id=task_id,
            previous_status=old_status,
            new_status=new_status
        )
        db.add(history_entry)
        db.commit()
        db.refresh(db_task)
        
        # 2. Update Temporal State in Neo4j
        neo4j_query = """
        MATCH (t:Task {id: $task_id})-[r:CURRENT_STATE]->(oldState:State)
        CREATE (newState:State {status: $new_status, timestamp: datetime()})
        CREATE (oldState)-[:TRANSITIONED_TO]->(newState)
        CREATE (t)-[:CURRENT_STATE]->(newState)
        DELETE r
        """
        try:
            neo4j_db.run(neo4j_query, task_id=task_id, new_status=new_status)
        except Exception as e:
            print(f"Neo4j Update Warning: {e}")
    
    return db_task

@router.get("/{task_id}/dependencies")
def get_task_dependencies(
    task_id: int,
    neo4j_db: Neo4jSession = Depends(get_neo4j_session)  # Added dependency here
):
    # Query Neo4j to find downstream task dependencies (tasks blocked by this task)
    neo4j_query = """
    MATCH path = (t:Task {id: $task_id})-[:DEPENDS_ON*]->(dep:Task)
    RETURN [n in nodes(path) | {id: n.id, title: n.title}] as dependency_chain
    """
    try:
        result = neo4j_db.run(neo4j_query, task_id=task_id)
        
        if not result:
            return {"task_id": task_id, "dependencies": [], "message": "No dependencies found."}
            
        dependencies = [record["dependency_chain"] for record in result if "dependency_chain" in record]
        
        if not dependencies:
            return {"task_id": task_id, "dependencies": [], "message": "No dependencies found."}
            
        return {"task_id": task_id, "dependencies": dependencies}
    except Exception as e:
        print(f"Neo4j Query Warning: {e}")
        return {"task_id": task_id, "dependencies": [], "error": str(e)}