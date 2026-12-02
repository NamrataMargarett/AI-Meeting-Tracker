# SHARED TEAM PARAMETERS & DATA CONTRACTS GUIDE

> **AI Meeting Action Tracker — Multi-Agent AI and Long-Term Knowledge Graph Memory**  
> **Document Purpose**: This reference sheet defines the **exact field names, parameter names, data types, status strings, and API payloads** used by the Frontend. All team members (Backend, AI/ML, Database, Testing) must use these exact parameters to ensure seamless integration.

---

## 1. CRITICAL ENUMS & CONSTANTS (STRICT SPELING & CASE)

> ⚠️ **IMPORTANT**: Do NOT rename, change capitalization, or use snake_case / camel_case for these constant values. The Frontend relies on exact string matches.

### 1.1 Task Status Values (`TaskStatus`)
Every task in the system must use one of these **6 exact status strings**:

```json
["Assigned", "In Progress", "Delayed", "Blocked", "Completed", "Reopened"]
```

- `"Assigned"` — Initial task assignment.
- `"In Progress"` — Work is actively ongoing.
- `"Delayed"` — Task timeline pushed back.
- `"Blocked"` — Work halted due to technical or external blocker.
- `"Completed"` — Task verified and signed off.
- `"Reopened"` — Previously completed task reopened for revision.

### 1.2 Application Access Roles (`ProjectRole`)
Project access permissions use these **5 exact role strings**:

```json
["Project Owner", "Admin", "Project Manager", "Member", "Viewer"]
```

### 1.3 Uncertainty Fallback Values (AI Extraction Rules)
If the AI processing pipeline cannot determine an owner or deadline from the transcript, return these exact fallback strings:

- Missing / Unclear Task Owner: `"Not identified"` (or `"Unknown"`)
- Missing / Unmentioned Deadline: `"Not specified"`

---

## 2. EXACT JSON FIELD NAMES & TYPES

### 2.1 Task Entity (`Task`)
Used in: Dashboard, Tasks Grid, Task Details, Timeline, Graph.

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

| Field Name | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `task_id` | `string` | **Yes** | Unique task identifier (e.g. `"TSK-101"`) |
| `project_id` | `string` | **Yes** | Associated project identifier (e.g. `"PRJ-101"`) |
| `task_name` | `string` | **Yes** | Summary title of the action item |
| `owner` | `string` | **Yes** | Identified owner name or `"Not identified"` |
| `deadline` | `string` | **Yes** | Date string (`YYYY-MM-DD`) or `"Not specified"` |
| `status` | `TaskStatus` | **Yes** | Must be one of the 6 valid status strings |
| `meeting_id` | `string` | **Yes** | ID of the meeting where last update occurred |
| `meeting_date` | `string` | **Yes** | Date string (`YYYY-MM-DD`) |
| `description` | `string` | No | Extended task description |
| `dependencies` | `string[]` | No | Array of dependent task names/IDs |

---

### 2.2 Task State Evolution Entry (`TaskHistoryEntry`)
Used in: Task Temporal Timeline (`TaskDetailsView.tsx`). Shows task state changes across sequential meetings.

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

| Field Name | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `task_id` | `string` | **Yes** | Target canonical task ID |
| `meeting_id` | `string` | **Yes** | Meeting ID where transition occurred |
| `meeting_date` | `string` | **Yes** | Date of meeting (`YYYY-MM-DD`) |
| `previous_status` | `TaskStatus \| null` | **Yes** | Status before this meeting (`null` for initial task extraction) |
| `new_status` | `TaskStatus` | **Yes** | Status resulting from this meeting |
| `update_description` | `string` | **Yes** | Summary rationale extracted from meeting speech |

---

### 2.3 Meeting Object (`Meeting`)
Used in: Meetings Catalog, Meeting Details, Dashboard.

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

---

### 2.4 AI Extraction Review Payload (`MeetingAnalysis` & `ExtractedTask`)
Used in: **AI Meeting Extraction Results Screen** (`MeetingAnalysisResultsView.tsx`).

```json
{
  "meeting_id": "MTG-001",
  "meeting_title": "Sprint Kickoff & OAuth2 Architecture Sync",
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
  "decisions": [
    "Adopt OAuth2 with JWT for session management"
  ],
  "progress_updates": [
    "Rahul Sharma completed initial PKCE auth client flow locally"
  ],
  "blockers": [
    "Backend Auth endpoint returns 404 - delaying OAuth token verification hookup"
  ],
  "dependencies": [
    "TSK-101 depends on Backend User Auth Endpoint v1"
  ],
  "status": "Pending Review"
}
```

---

### 2.5 Neo4j Knowledge Graph Payload (`GraphNode` & `GraphEdge`)
Used in: Knowledge Graph Canvas (`KnowledgeGraphView.tsx`).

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

## 3. FASTAPI API ENDPOINTS & HTTP HEADERS

### 3.1 Global Parameters
- **Base URL**: `http://localhost:8000/api/v1`
- **Authentication Header**: `Authorization: Bearer <token>`
- **Content-Type**: `application/json` (except Audio Upload: `multipart/form-data`)

### 3.2 Endpoint Quick Reference Table

| Target Feature | Method | Endpoint Path | Payload / Query | Expected Output |
| :--- | :--- | :--- | :--- | :--- |
| **User Sign In** | `POST` | `/api/v1/auth/login` | `{ email, password }` | `{ success: true, token: "...", user: {...} }` |
| **User Sign Up** | `POST` | `/api/v1/auth/register` | `{ full_name, email, password }` | `{ success: true, token: "...", user: {...} }` |
| **Fetch Meetings** | `GET` | `/api/v1/meetings` | None | `Meeting[]` array |
| **Upload Audio** | `POST` | `/api/v1/meetings/upload` | `FormData(file, meeting_title, meeting_date)` | `{ success: true, meeting_id: "MTG-001" }` |
| **Process AI Extraction** | `POST` | `/api/v1/meetings/:id/process` | None | `{ success: true, message: "Analysis complete" }` |
| **Get AI Analysis** | `GET` | `/api/v1/meetings/:id/analysis` | None | `MeetingAnalysis` payload |
| **Commit Graph Extractions** | `POST` | `/api/v1/meetings/:id/commit-graph` | None | `{ success: true, message: "Committed to graph" }` |
| **Fetch Canonical Tasks** | `GET` | `/api/v1/tasks` | None | `Task[]` array |
| **Fetch Task History** | `GET` | `/api/v1/tasks/:id/history` | None | `TaskHistoryEntry[]` timeline array |
| **Fetch Project Graph** | `GET` | `/api/v1/projects/:id/graph` | None | `{ nodes: GraphNode[], edges: GraphEdge[] }` |
| **Invite Team Member** | `POST` | `/api/v1/projects/:id/invite` | `{ email, role }` | `{ success: true, invitation: {...} }` |

---

## 4. RESPONSIBILITY CHECKSHEET FOR TEAMMATES

### For Member 2 (Backend & Database Developer):
1. Create PostgreSQL database tables with exact column names: `task_id`, `project_id`, `meeting_id`, `task_name`, `owner`, `deadline`, `status`, `previous_status`, `new_status`, `update_description`.
2. Implement FastAPI endpoint routes matching the table above.
3. Return JWT tokens upon successful login (`POST /api/v1/auth/login`).

### For Member 3 (AI/ML Developer):
1. Process audio into transcript text with format `[MM:SS] Speaker Name: Text`.
2. Extract tasks directly from speech (e.g. *"Rahul will build OAuth2"* → `owner: "Rahul Sharma"`).
3. Set `identified_owner: "Not identified"` if owner is missing; `deadline: "Not specified"` if deadline is missing.
4. Calculate `confidence_score` (0-100) and set `needs_review: true` if < 75%.
5. Run pgvector similarity matching against existing tasks to populate `matched_existing_task_id`.
6. Construct Neo4j nodes (`:Project`, `:Meeting`, `:Task`, `:Owner`) and edges (`HAS_MEETING`, `IDENTIFIED`, `COMPLETED`, `ASSIGNED_TO`).

### For Member 4 (Testing & Deployment):
1. Spin up Docker containers for FastAPI (`port 8000`), PostgreSQL (`port 5432`), and Neo4j (`port 7474/7687`).
2. Run test suites verifying task state transitions across sequential meetings (`Assigned` → `In Progress` → `Blocked` → `Completed`).

---

*Keep this reference sheet open during development to ensure 100% parameter alignment across all modules.*
