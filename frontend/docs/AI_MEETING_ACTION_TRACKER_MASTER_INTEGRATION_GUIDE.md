# AI MEETING ACTION TRACKER — MASTER TECHNICAL INTEGRATION & SHARED PARAMETERS SPECIFICATION

> **Project Title**: AI Meeting Action Tracker — Using Multi-Agent AI and Long-Term Knowledge Graph Memory  
> **Document Version**: 2.0.0 (Unified Master Document)  
> **Target Audience**: Backend Developers (FastAPI), Database Engineers (PostgreSQL/SQLite), AI/ML Engineers (Whisper STT, Multi-Agent LLMs), Knowledge Graph Engineers (Neo4j), and QA/Deployment Engineers.  
> **Document Status**: Complete Single-Source-of-Truth Technical Specification.

---

## 1. PROJECT OVERVIEW & CORE RESEARCH FOCUS

### 1.1 Project Purpose
Project teams conduct multiple meetings over platforms such as Zoom, Microsoft Teams, or Google Meet. Important information regarding task assignments, responsibilities, deadlines, decisions, progress updates, blockers, and dependencies is distributed across different meetings.

Our system processes meeting audio/transcripts, extracts action items dynamically, resolves task identities across meetings, reconstructs task state evolution over time, and commits entities to a long-term **Neo4j Knowledge Graph**.

### 1.2 Core Research Focus
**Temporal reconstruction of project-task states from information distributed across multiple meetings.**

```
  +-------------------+       +-------------------+       +--------------------+
  | Meeting 1 (Sept 10)|  -->  | Meeting 2 (Sept 13)|  -->  | Meeting 3 (Sept 16)|
  | Task Assigned     |       | In Progress       |       | Blocked            |
  +-------------------+       +-------------------+       +--------------------+
                                                                    |
                                                                    v
                                                          +--------------------+
                                                          | Meeting 4 (Sept 19)|
                                                          | Completed          |
                                                          +--------------------+
```

---

## 2. CRITICAL SHARED PARAMETERS & CONSTANTS (MUST MATCH 100%)

> ⚠️ **STRICT SPELING & CASE REQUIREMENT**: Do NOT alter, rename, or change the capitalization of these strings. The frontend relies on exact string equality.

### 2.1 Enforced Task Status Enum (`TaskStatus`)
Every task state transition must use one of these **6 exact status strings**:

```json
["Assigned", "In Progress", "Delayed", "Blocked", "Completed", "Reopened"]
```

- `"Assigned"`: Initial task extraction and assignment.
- `"In Progress"`: Work is actively ongoing.
- `"Delayed"`: Task timeline pushed back.
- `"Blocked"`: Progress halted due to a technical or external blocker.
- `"Completed"`: Task verified and signed off.
- `"Reopened"`: Previously completed task reopened for revision.

### 2.2 Application Access Roles (`ProjectRole`)
Project membership permissions use these **5 exact role strings**:

```json
["Project Owner", "Admin", "Project Manager", "Member", "Viewer"]
```

- `Project Owner`: Creator of the project. Full access to settings, membership, and role assignments.
- `Admin`: Helps manage project membership and settings according to permissions.
- `Project Manager`: Views project progress and manages project tasks.
- `Member`: Views project information and works with assigned tasks.
- `Viewer`: Read-only access to project information.

### 2.3 AI Extraction Uncertainty Fallback Strings
If the AI processing pipeline cannot determine an owner or deadline from the transcript, return these exact fallback strings:

- Missing / Unclear Task Owner: `"Not identified"` (or `"Unknown"`)
- Missing / Unmentioned Deadline: `"Not specified"`

### 2.4 API Headers & URL Standards
- **Base API URL**: `http://localhost:8000/api/v1`
- **Authentication Header**: `Authorization: Bearer <token>`
- **Date Format**: ISO 8601 string (`YYYY-MM-DD`, e.g. `"2026-09-20"`)

---

## 3. EXACT JSON DATA SCHEMAS & TYPES

### 3.1 Task Entity (`Task`)
```json
{
  "task_id": "TSK-101",
  "project_id": "PRJ-101",
  "task_name": "Implement OAuth2 SSO Login Module",
  "owner": "Rahul Sharma",
  "deadline": "2026-09-22",
  "status": "Completed",
  "meeting_id": "MTG-004",
  "meeting_date": "2026-09-19",
  "description": "Build secure Google/GitHub OAuth2 authentication with JWT tokens.",
  "dependencies": [
    "Backend User Auth Endpoint v1",
    "JWT Secret Key Config"
  ],
  "project_name": "Nexus AI Core Gateway",
  "meeting_title": "Sprint Review & Release Sign-Off"
}
```

### 3.2 Task State Evolution Entry (`TaskHistoryEntry`)
```json
{
  "task_id": "TSK-101",
  "meeting_id": "MTG-003",
  "meeting_date": "2026-09-16",
  "previous_status": "In Progress",
  "new_status": "Blocked",
  "update_description": "Work blocked because backend user auth endpoint is missing and returning 404 errors."
}
```

### 3.3 Meeting Entity (`Meeting`)
```json
{
  "meeting_id": "MTG-001",
  "project_id": "PRJ-101",
  "meeting_title": "Sprint Kickoff & OAuth2 Architecture Sync",
  "meeting_date": "2026-09-10",
  "duration_minutes": 45,
  "transcript": "[00:01] Rahul Sharma: Good morning team...\n[00:05] Rahul Sharma: I will take ownership of the OAuth2 SSO Login Module by Friday.",
  "processing_status": "Completed",
  "summary": "Aligned on authentication scope and delegated OAuth2 module architecture.",
  "decisions": [
    "Adopt OAuth2 with JWT for session management",
    "Store temporal graph node dependencies in PostgreSQL + Neo4j shadow schema"
  ],
  "extracted_tasks_count": 3
}
```

### 3.4 AI Meeting Extraction Payload (`MeetingAnalysis` & `ExtractedTask`)
```json
{
  "meeting_id": "MTG-001",
  "meeting_title": "Sprint Kickoff Sync",
  "meeting_date": "2026-09-10",
  "participants": ["Rahul Sharma", "Priya Patel", "Alex Rivera", "Kavita Roy"],
  "extracted_tasks": [
    {
      "extraction_id": "EXT-101",
      "task_name": "Implement OAuth2 SSO Login Module",
      "identified_owner": "Rahul Sharma",
      "deadline": "2026-09-22",
      "proposed_status": "Assigned",
      "confidence_score": 95,
      "needs_review": false,
      "matched_existing_task_id": "TSK-101",
      "confirmed": false,
      "meeting_id": "MTG-001"
    },
    {
      "extraction_id": "EXT-102",
      "task_name": "Setup Initial Vector Indexing Schema",
      "identified_owner": "Not identified",
      "deadline": "Not specified",
      "proposed_status": "Assigned",
      "confidence_score": 65,
      "needs_review": true,
      "matched_existing_task_id": null,
      "confirmed": false,
      "meeting_id": "MTG-001"
    }
  ],
  "decisions": ["Adopt OAuth2 with JWT for session management"],
  "progress_updates": ["Rahul completed PKCE auth client flow locally"],
  "blockers": ["Backend Auth endpoint returns 404"],
  "dependencies": ["TSK-101 depends on Backend User Auth Endpoint v1"],
  "status": "Pending Review"
}
```

### 3.5 Neo4j Knowledge Graph Payload (`GraphNode` & `GraphEdge`)
```json
{
  "nodes": [
    { "id": "prj-101", "label": "Nexus AI Core Gateway", "type": "project", "details": "Active Lead: Rahul Sharma" },
    { "id": "mtg-001", "label": "MTG-001: Kickoff Sync", "type": "meeting", "details": "Date: Sept 10" },
    { "id": "tsk-101", "label": "TSK-101: OAuth2 SSO Module", "type": "task", "status": "Completed", "details": "Owner: Rahul Sharma" },
    { "id": "own-rahul", "label": "Rahul Sharma", "type": "owner", "details": "Lead Developer" }
  ],
  "edges": [
    { "id": "e1", "source": "prj-101", "target": "mtg-001", "label": "HAS_MEETING" },
    { "id": "e5", "source": "mtg-001", "target": "tsk-101", "label": "IDENTIFIED" },
    { "id": "e8", "source": "mtg-004", "target": "tsk-101", "label": "COMPLETED" },
    { "id": "e11", "source": "tsk-101", "target": "own-rahul", "label": "ASSIGNED_TO" }
  ]
}
```

- **Node Types**: `"project"`, `"meeting"`, `"task"`, `"owner"`
- **Edge Labels**: `"HAS_MEETING"`, `"IDENTIFIED"`, `"UPDATED_STATE"`, `"COMPLETED"`, `"ASSIGNED_TO"`, `"DEPENDS_ON"`, `"BLOCKED_BY"`

---

## 4. API ENDPOINT & CONTRACT SPECIFICATIONS

| Feature | HTTP Method | Endpoint Path | Payload / Input | Response Payload |
| :--- | :--- | :--- | :--- | :--- |
| **Sign In** | `POST` | `/api/v1/auth/login` | `{ email, password }` | `{ success: true, token, user }` |
| **Sign Up** | `POST` | `/api/v1/auth/register` | `{ full_name, email, password }` | `{ success: true, token, user }` |
| **Get User Profile** | `GET` | `/api/v1/auth/me` | Bearer Token Header | `User` object |
| **Get Projects** | `GET` | `/api/v1/projects` | Bearer Token Header | `Project[]` array |
| **Create Project** | `POST` | `/api/v1/projects` | `{ name, description, category }` | `Project` object |
| **Get Project Members** | `GET` | `/api/v1/projects/:id/members` | None | `ProjectMember[]` array |
| **Invite Member** | `POST` | `/api/v1/projects/:id/invite` | `{ email, role }` | `{ success: true, invitation }` |
| **Get Meetings** | `GET` | `/api/v1/meetings` | None | `Meeting[]` array |
| **Get Meeting Details** | `GET` | `/api/v1/meetings/:id` | None | `Meeting` object |
| **Upload Audio** | `POST` | `/api/v1/meetings/upload` | `FormData(file, title, date)` | `{ success: true, meeting_id }` |
| **Process AI Pipeline** | `POST` | `/api/v1/meetings/:id/process` | None | `{ success: true, message }` |
| **Get AI Analysis** | `GET` | `/api/v1/meetings/:id/analysis` | None | `MeetingAnalysis` JSON |
| **Commit Graph Extractions**| `POST` | `/api/v1/meetings/:id/commit-graph` | None | `{ success: true, message }` |
| **Get Tasks** | `GET` | `/api/v1/tasks` | None | `Task[]` array |
| **Get Task Details** | `GET` | `/api/v1/tasks/:id` | None | `Task` object |
| **Get Task History** | `GET` | `/api/v1/tasks/:id/history` | None | `TaskHistoryEntry[]` timeline array |
| **Get Knowledge Graph** | `GET` | `/api/v1/projects/:id/graph` | None | `{ nodes, edges }` |

---

## 5. TEAMMATE RESPONSIBILITY CHECKLISTS

### 5.1 Member 2 (Backend & Database Developer Checklist)
- [ ] Implement FastAPI server running at `http://localhost:8000/api/v1` with CORS enabled for `http://localhost:5173`.
- [ ] Implement JWT Bearer token middleware (`Authorization: Bearer <token>`).
- [ ] Create PostgreSQL database tables with exact column names: `task_id`, `project_id`, `meeting_id`, `task_name`, `owner`, `deadline`, `status`, `previous_status`, `new_status`, `update_description`.
- [ ] Implement REST API endpoints matching the Section 4 API table above.

### 5.2 Member 3 (AI/ML Developer Checklist)
- [ ] Implement Whisper STT audio transcription producing formatted timestamps `[MM:SS] Speaker Name: Utterance`.
- [ ] Implement speaker diarization mapping speaker tracks to participant names.
- [ ] Implement Multi-Agent LLM extraction prompt pipeline returning `ExtractedTask[]` with `confidence_score` and `needs_review` flags.
- [ ] Enforce fallback rules: return `identified_owner: "Not identified"` if owner is unclear; `deadline: "Not specified"` if unmentioned. Do NOT invent owners.
- [ ] Implement pgvector similarity matcher for Task Identity Resolution across sequential meetings (proposed threshold: `0.85`).
- [ ] Construct Neo4j nodes (`:Project`, `:Meeting`, `:Task`, `:Owner`) and relationships (`HAS_MEETING`, `IDENTIFIED`, `UPDATED_STATE`, `COMPLETED`, `ASSIGNED_TO`).

### 5.3 Member 4 (Testing, Integration & Deployment Developer Checklist)
- [ ] Create Docker Compose configuration running FastAPI (port `8000`), PostgreSQL (port `5432`), and Neo4j (port `7474`/`7687`).
- [ ] Implement E2E test suite verifying the full user journey:  
  `Login → Create Project → Upload Audio → AI Extraction → Review & Confirm → Graph Memory Update`.

---

## 6. END-TO-END DATA FLOW DIAGRAM

```
[User Browser (MeetingUploadModal)]
      |
      | 1. Submit Audio File + Title
      v
[FastAPI Backend (/api/v1/meetings/upload)]
      |
      | 2. Save binary file & insert meeting record
      v
[Whisper STT & Multi-Agent AI Pipeline]
      |
      | 3. Transcribe audio + Diarize speakers
      | 4. Extract Tasks, Owners, Deadlines, Decisions
      | 5. Run pgvector Task Identity Resolution against canonical database
      v
[FastAPI Backend Database]
      |
      | 6. Save raw extraction payload (status="Pending Review")
      v
[User Browser (MeetingAnalysisResultsView)]
      |
      | 7. User reviews confidence scores, edits unknown owners/deadlines, clicks "Confirm All"
      v
[FastAPI Backend (/api/v1/meetings/:id/commit-graph)]
      |
      | 8. Insert/Update canonical Task records in PostgreSQL
      | 9. Append Task History Entry (Assigned -> In Progress -> Blocked -> Completed)
      | 10. Execute Cypher queries to update Neo4j Knowledge Graph
      v
[User Browser (DashboardView, TaskDetailsView, KnowledgeGraphView)]
      |
      | 11. Render updated task temporal timeline & interactive Neo4j graph memory canvas
```

---

## 7. REPOSITORY STARTUP & BUILD COMMANDS

```bash
# 1. Install frontend dependencies
cd frontend
npm install

# 2. Run local Vite development server (port 5173)
npm run dev

# 3. Verify TypeScript build and bundle production artifacts
npm run build
```

---

*Master Specification Guide generated from verified frontend codebase audit.*
