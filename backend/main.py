from dotenv import load_dotenv
load_dotenv()
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base
from models import sql_models

# Routers
from routers import tasks, auth, meetings, dashboard
from routers import tasks, auth, meetings, dashboard, projects
# Create all database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI Meeting Action Tracker API",
    description="Backend API for managing meetings, tasks, and Neo4j knowledge graphs.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Route registry
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(meetings.router, prefix="/api/meetings", tags=["Meetings"])
app.include_router(tasks.router, tags=["Tasks"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["Dashboard"])
app.include_router(projects.router, prefix="/api/projects", tags=["Projects"])
@app.get("/", tags=["Health Check"])
def health_check():
    return {"status": "Backend running", "database": "SQLite", "graph": "Neo4j"}