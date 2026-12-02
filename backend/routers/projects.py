
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import sql_models
from schemas import pydantic_schemas

router = APIRouter(tags=["Projects"])


@router.post("/", response_model=pydantic_schemas.ProjectResponse)
def create_project(
    project: pydantic_schemas.ProjectCreate,
    db: Session = Depends(get_db)
):
    owner = db.query(sql_models.User).filter(
        sql_models.User.id == project.owner_id
    ).first()

    if not owner:
        raise HTTPException(
            status_code=404,
            detail="Project owner not found"
        )

    new_project = sql_models.Project(
        name=project.name,
        description=project.description,
        owner_id=project.owner_id
    )

    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    return new_project


@router.get("/", response_model=list[pydantic_schemas.ProjectResponse])
def get_projects(
    owner_id: int = None,
    db: Session = Depends(get_db)
):
    query = db.query(sql_models.Project)

    if owner_id is not None:
        query = query.filter(
            sql_models.Project.owner_id == owner_id
        )

    return query.all()


@router.get("/{project_id}", response_model=pydantic_schemas.ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_db)
):
    project = db.query(sql_models.Project).filter(
        sql_models.Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    return project
