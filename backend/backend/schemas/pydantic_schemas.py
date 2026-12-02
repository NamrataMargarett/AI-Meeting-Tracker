from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

# =======================
# USER SCHEMAS
# =======================
class UserBase(BaseModel):
    name: str
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True  # Allows Pydantic to read SQLAlchemy models

# =======================
# PROJECT SCHEMAS
# =======================
class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None

class ProjectCreate(ProjectBase):
    owner_id: int

class ProjectResponse(ProjectBase):
    id: int
    owner_id: int

    class Config:
        from_attributes = True

# =======================
# MEETING SCHEMAS
# =======================
class MeetingBase(BaseModel):
    title: str
    audio_url: Optional[str] = None
    transcript: Optional[str] = None

class MeetingCreate(MeetingBase):
    project_id: int

class MeetingResponse(MeetingBase):
    id: int
    project_id: int
    date: datetime

    class Config:
        from_attributes = True

# =======================
# TASK SCHEMAS
# =======================
class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    status: str = "Assigned"
    deadline: Optional[datetime] = None

class TaskCreate(TaskBase):
    meeting_id: int
    owner_id: int

class TaskUpdate(BaseModel):
    status: Optional[str] = None
    description: Optional[str] = None
    deadline: Optional[datetime] = None

class TaskResponse(TaskBase):
    id: int
    meeting_id: int
    owner_id: int

    class Config:
        from_attributes = True

# =======================
# TASK HISTORY SCHEMAS
# =======================
class TaskHistoryResponse(BaseModel):
    id: int
    task_id: int
    previous_status: str
    new_status: str
    changed_at: datetime

    class Config:
        from_attributes = True