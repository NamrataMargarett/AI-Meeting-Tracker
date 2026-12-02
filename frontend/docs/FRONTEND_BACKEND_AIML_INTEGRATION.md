# FRONTEND TO BACKEND & AI/ML INTEGRATION SPECIFICATION

> **Project Title**: AI Meeting Action Tracker — Using Multi-Agent AI and Long-Term Knowledge Graph Memory  
> **Document Version**: 1.0.0  
> **Target Audience**: Backend Developers (FastAPI), Database Engineers (PostgreSQL/SQLite), AI/ML Engineers (Whisper STT, Multi-Agent LLMs), Knowledge Graph Engineers (Neo4j), and QA/Deployment Engineers.  
> **Document Status**: Production Specification — Based on verified frontend codebase audit.

---

## 1. PROJECT OVERVIEW & ARCHITECTURE

### 1.1 Core Research Focus
The central research focus of this system is:
**Temporal reconstruction of project-task states from information distributed across multiple meetings.**

In real-world engineering teams, task assignments, status updates, technical dependencies, and blockers are discussed across multiple separate meetings over time. Rather than treating each meeting as an isolated event, this system connects meeting transcripts, extracts action items dynamically, maps newly mentioned tasks to existing canonical task identities, maintains historical state transitions, and presents a connected long-term project memory via a **Neo4j Knowledge Graph** and **Temporal Evolution Timeline**.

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

### 1.2 Intended End-to-End System Workflow
1. **User Session & Workspace**: User authenticates, creates or opens a project workspace, and manages project access roles.
2. **Meeting Submission**: User uploads meeting audio (`.mp3`, `.wav`, `.m4a`) or submits meeting transcripts with title and date metadata.
3. **Audio Preprocessing & STT**: Speech-to-Text engine (Whisper) converts audio to indexed transcript chunks with timestamps.
4. **Speaker Diarization**: AI identifies distinct speakers in the meeting conversation.
5. **Multi-Agent Task Extraction**: AI extracts tasks, assigned owners (from speech context), deadlines, decisions, progress updates, blockers, and dependencies.
6. **Task Identity Resolution**: Multi-agent matching engine determines whether an extracted task corresponds to a task discussed in previous meetings or represents a new canonical task.
7. **Temporal State Reconstruction**: System updates the task's chronological state history while preserving all previous historical entries without overwriting them.
8. **Knowledge Graph Integration**: Project, meeting, task, owner, and dependency entities are committed to the Neo4j Knowledge Graph.
9. **Interactive UI Presentation**: Frontend displays the extracted items in the **AI Extraction & Review Screen**, allowing human-in-the-loop review and confirmation before committing to the project memory dashboard, timeline, and graph canvas.

### 1.3 Actual Frontend Technology Stack
- **Framework & Runtime**: React 19.2.8 with TypeScript 7.0.2 & Vite 8.3.0.
- **Styling**: Tailwind CSS v4.3.3 with custom dark navy glassmorphism (`#070a12`, `#080c14`, `#0f172a`).
- **Animation & Motion**: Framer Motion 13.4.0.
- **Iconography**: Lucide React 1.47.0.
- **Charts & Visualizations**: Recharts 3.10.1 (Donut & Pie charts) + SVG Dynamic Canvas (Knowledge Graph).
- **State Management**: React state hooks (`useState`, `useEffect`) with browser `localStorage` session persistence.

---

## 2. FRONTEND MODULE INVENTORY

The following table documents every active page, view, and primary component verified in the frontend codebase.

| Module / Page Name | File Path | Main Responsibility | Consumed Data | Supported User Actions | Implementation Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Login View** | [LoginView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/auth/LoginView.tsx) | User authentication entry point | Email, password inputs | Sign In, Password Show/Hide toggle, Google Sign In (demo), Reset Password modal, Navigate to Sign Up | Functional Mock (`authService`) |
| **Sign Up View** | [SignUpView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/auth/SignUpView.tsx) | User account registration | Full Name, Email, Password, Confirm Password | Create account, Password validation, Google Sign Up (demo), Navigate to Login | Functional Mock (`authService`) |
| **Onboarding View** | [OnboardingView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/auth/OnboardingView.tsx) | First-time project workspace setup | Project Name, Description, Category, Invitation Code | Create project as Project Owner, Join existing team via code | Functional Mock (`teamService`) |
| **Dashboard View** | [DashboardView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/dashboard/DashboardView.tsx) | High-level project metrics & pipeline hero | `Meeting[]`, `Task[]`, `Project[]` | View status distribution donut chart, track project completion %, view recent state transitions, trigger upload modal | Functional Mock (`api.ts`) |
| **Projects View** | [ProjectsView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/projects/ProjectsView.tsx) | Project portfolio management | `Project[]`, `Task[]`, `Meeting[]` | Filter projects, view project-level task breakdowns, open project meetings/tasks | Functional Mock (`api.ts`) |
| **Meetings View** | [MeetingsView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/meetings/MeetingsView.tsx) | Meeting index & transcript catalog | `Meeting[]` | Search meetings, filter by date/status, open meeting details, trigger upload modal | Functional Mock (`api.ts`) |
| **Meeting Details View** | [MeetingDetailsView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/meetings/MeetingDetailsView.tsx) | Meeting summary & indexed transcript viewer | `Meeting`, `Task[]` | Search transcript text, view speaker conversation bubbles, navigate to AI Extraction Review screen | Functional Mock (`api.ts`) |
| **Meeting Extraction Review** | [MeetingAnalysisResultsView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/meetings/MeetingAnalysisResultsView.tsx) | Human-in-the-loop review of AI extracted items | `MeetingAnalysis`, `ExtractedTask[]` | Inspect extracted tasks, review confidence scores, edit unknown owners/deadlines inline, confirm extractions, commit to graph | Functional Mock (`api.ts`) |
| **Meeting Upload Modal** | [MeetingUploadModal.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/meetings/MeetingUploadModal.tsx) | Drag-and-drop meeting recording submission | File object, meeting title, date metadata | Select file (`.mp3`, `.wav`, `.txt`), input metadata, simulate multi-agent AI processing | Functional Mock (`api.ts`) |
| **Tasks View** | [TasksView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/tasks/TasksView.tsx) | Central task exploration grid & search | `Task[]` | Filter by status (`Assigned`, `In Progress`, `Delayed`, `Blocked`, `Completed`, `Reopened`), search by owner/name | Functional Mock (`api.ts`) |
| **Task Details View** | [TaskDetailsView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/tasks/TaskDetailsView.tsx) | Single task temporal history timeline | `Task`, `TaskHistoryItem[]` | View task attributes, technical dependencies, and chronological state evolution across sequential meetings | Functional Mock (`api.ts`) |
| **Timeline View** | [TimelineView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/timeline/TimelineView.tsx) | Project-wide temporal activity timeline | `Task[]`, `Meeting[]`, `Project[]` | Filter timeline by task status transition events across dates | Functional Mock (`api.ts`) |
| **Knowledge Graph View** | [KnowledgeGraphView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/knowledge-graph/KnowledgeGraphView.tsx) | Interactive Neo4j memory graph visualizer | `GraphNode[]`, `GraphEdge[]` | Zoom/pan canvas, filter nodes by type (`project`, `meeting`, `task`, `owner`), inspect node details | Functional Mock (`api.ts`) |
| **Team Management View** | [TeamManagementView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/team/TeamManagementView.tsx) | Project access role governance & member invitations | `ProjectMember[]`, `ProjectInvitation[]` | Invite member by email, assign role (`Project Owner`, `Admin`, `Project Manager`, `Member`, `Viewer`), update role, remove member | Functional Mock (`teamService`) |
| **Settings View** | [SettingsView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/settings/SettingsView.tsx) | User profile & UI workspace preferences | Logged-in `User` | Change UI theme accent preset (`cyan`, `violet`, `emerald`), toggle alert toasts, view profile session | Functional Mock (`authService`) |

---

## 3. FUNCTION AND SERVICE INVENTORY

This section details every function implemented in the frontend service files ([api.ts](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/lib/services/api.ts), [authService.ts](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/lib/services/authService.ts), [teamService.ts](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/lib/services/teamService.ts)).

### 3.1 Verified API Functions in `src/lib/services/api.ts`

#### 1. `getMeetings()`
- **File Path**: `src/lib/services/api.ts` (Lines 29-35)
- **Signature**: `export async function getMeetings(): Promise<Meeting[]>`
- **Parameters**: None
- **Return Type**: `Promise<Meeting[]>`
- **Invoked By**: `App.tsx`
- **Current Behavior**: Resolves `MOCK_MEETINGS` array after 200ms delay.
- **Expected Backend Endpoint**: `GET /api/v1/meetings`
- **Backend Responsibility**: Query database for all meetings associated with active project.

#### 2. `getMeetingById(meetingId)`
- **File Path**: `src/lib/services/api.ts` (Lines 37-43)
- **Signature**: `export async function getMeetingById(meetingId: string): Promise<Meeting | null>`
- **Parameters**: `meetingId: string`
- **Return Type**: `Promise<Meeting | null>`
- **Invoked By**: `App.tsx`
- **Current Behavior**: Filters `MOCK_MEETINGS` by `meeting_id`.
- **Expected Backend Endpoint**: `GET /api/v1/meetings/:meetingId`
- **Backend Responsibility**: Return single meeting metadata and full transcript text.

#### 3. `getTasks()`
- **File Path**: `src/lib/services/api.ts` (Lines 45-50)
- **Signature**: `export async function getTasks(): Promise<Task[]>`
- **Parameters**: None
- **Return Type**: `Promise<Task[]>`
- **Invoked By**: `App.tsx`
- **Current Behavior**: Resolves `MOCK_TASKS` array after 200ms delay.
- **Expected Backend Endpoint**: `GET /api/v1/tasks`
- **Backend Responsibility**: Return all canonical tasks and their latest reconstructed state.

#### 4. `getTaskDetails(taskId)`
- **File Path**: `src/lib/services/api.ts` (Lines 52-58)
- **Signature**: `export async function getTaskDetails(taskId: string): Promise<Task | null>`
- **Parameters**: `taskId: string`
- **Return Type**: `Promise<Task | null>`
- **Invoked By**: `App.tsx`, `TaskDetailsView.tsx`
- **Current Behavior**: Filters `MOCK_TASKS` by `task_id`.
- **Expected Backend Endpoint**: `GET /api/v1/tasks/:taskId`
- **Backend Responsibility**: Return task attributes, dependencies, and source meeting reference.

#### 5. `uploadMeeting(file)`
- **File Path**: `src/lib/services/api.ts` (Lines 60-72)
- **Signature**: `export async function uploadMeeting(file: File): Promise<{ success: boolean; message: string }>`
- **Parameters**: `file: File`
- **Return Type**: `Promise<{ success: boolean; message: string }>`
- **Invoked By**: `MeetingUploadModal.tsx`
- **Current Behavior**: Simulates upload delay (800ms) and returns demonstration message.
- **Expected Backend Endpoint**: `POST /api/v1/meetings/upload` (Multipart Form Data)
- **Backend/AI Responsibility**: Receive audio file, store binary in storage/S3, trigger Whisper STT & LLM extraction worker.

#### 6. `getTaskHistory(taskId)`
- **File Path**: `src/lib/services/api.ts` (Lines 74-93)
- **Signature**: `export async function getTaskHistory(taskId: string): Promise<TaskHistoryItem[]>`
- **Parameters**: `taskId: string`
- **Return Type**: `Promise<TaskHistoryItem[]>`
- **Invoked By**: `TaskDetailsView.tsx`
- **Current Behavior**: Looks up `MOCK_TASK_HISTORIES[taskId]`.
- **Expected Backend Endpoint**: `GET /api/v1/tasks/:taskId/history`
- **Backend/AI Responsibility**: Query database for all chronological state transition entries recorded across sequential meetings for this task ID.

#### 7. `getProjects()`
- **File Path**: `src/lib/services/api.ts` (Lines 95-100)
- **Signature**: `export async function getProjects(): Promise<Project[]>`
- **Parameters**: None
- **Return Type**: `Promise<Project[]>`
- **Invoked By**: `App.tsx`
- **Current Behavior**: Resolves `MOCK_PROJECTS` array.
- **Expected Backend Endpoint**: `GET /api/v1/projects`
- **Backend Responsibility**: Return projects user has access to.

#### 8. `getProjectGraph(projectId)`
- **File Path**: `src/lib/services/api.ts` (Lines 102-114)
- **Signature**: `export async function getProjectGraph(projectId: string): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }>`
- **Parameters**: `projectId: string`
- **Return Type**: `Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }>`
- **Invoked By**: `App.tsx`, `KnowledgeGraphView.tsx`
- **Current Behavior**: Resolves `MOCK_GRAPH_NODES` and `MOCK_GRAPH_EDGES`.
- **Expected Backend Endpoint**: `GET /api/v1/projects/:projectId/graph`
- **Backend/Neo4j Responsibility**: Run Cypher query on Neo4j database to return project nodes, meeting nodes, task nodes, owner nodes, and connecting relationships.

#### 9. `processMeeting(meetingId)`
- **File Path**: `src/lib/services/api.ts` (Lines 123-132)
- **Signature**: `export async function processMeeting(meetingId: string): Promise<{ success: boolean; message: string }>`
- **Parameters**: `meetingId: string`
- **Return Type**: `Promise<{ success: boolean; message: string }>`
- **Invoked By**: `MeetingUploadModal.tsx`
- **Current Behavior**: Resolves success after 800ms.
- **Expected Backend/AI Endpoint**: `POST /api/v1/meetings/:meetingId/process`
- **AI Responsibility**: Trigger Whisper STT, diarization, LLM task extraction, and identity resolution.

#### 10. `getMeetingAnalysis(meetingId)`
- **File Path**: `src/lib/services/api.ts` (Lines 135-200)
- **Signature**: `export async function getMeetingAnalysis(meetingId: string): Promise<MeetingAnalysis>`
- **Parameters**: `meetingId: string`
- **Return Type**: `Promise<MeetingAnalysis>`
- **Invoked By**: `MeetingAnalysisResultsView.tsx`
- **Current Behavior**: Resolves mock `MeetingAnalysis` structure with extracted tasks, confidence scores, decisions, blockers, and progress updates.
- **Expected Backend Endpoint**: `GET /api/v1/meetings/:meetingId/analysis`
- **Backend/AI Responsibility**: Return raw extracted items pending human confirmation.

#### 11. `confirmExtractedTask(extractionId, updates)`
- **File Path**: `src/lib/services/api.ts` (Lines 202-225)
- **Signature**: `export async function confirmExtractedTask(extractionId: string, updates?: Partial<ExtractedTask>): Promise<{ success: boolean; task?: ExtractedTask }>`
- **Parameters**: `extractionId: string`, `updates?: Partial<ExtractedTask>`
- **Return Type**: `Promise<{ success: boolean; task?: ExtractedTask }>`
- **Invoked By**: `MeetingAnalysisResultsView.tsx`
- **Expected Backend Endpoint**: `POST /api/v1/tasks/confirm`
- **Backend Responsibility**: Save user-corrected task owner/deadline and commit canonical task entry.

#### 12. `confirmAllMeetingExtractions(meetingId)`
- **File Path**: `src/lib/services/api.ts` (Lines 228-238)
- **Signature**: `export async function confirmAllMeetingExtractions(meetingId: string): Promise<{ success: boolean; message: string }>`
- **Parameters**: `meetingId: string`
- **Return Type**: `Promise<{ success: boolean; message: string }>`
- **Invoked By**: `MeetingAnalysisResultsView.tsx`
- **Expected Backend Endpoint**: `POST /api/v1/meetings/:meetingId/commit-graph`
- **Backend/Neo4j Responsibility**: Commit all confirmed tasks and relations into Neo4j graph and update temporal histories.

---

### 3.2 Verified Authentication Functions in `src/lib/services/authService.ts`

- `getCurrentUser(): Promise<User | null>` (Reads `localStorage`) → **Backend Endpoint**: `GET /api/v1/auth/me`
- `signIn(email, password): Promise<{ success, user, error }>` → **Backend Endpoint**: `POST /api/v1/auth/login`
- `signUp(fullName, email, password): Promise<{ success, user, error }>` → **Backend Endpoint**: `POST /api/v1/auth/register`
- `signInWithGoogle(): Promise<{ success, user, message }>` → **Backend Endpoint**: `POST /api/v1/auth/google` (OAuth2 PKCE Token Exchange)
- `signOut(): Promise<void>` → **Backend Endpoint**: `POST /api/v1/auth/logout`
- `requestPasswordReset(email): Promise<{ success, message }>` → **Backend Endpoint**: `POST /api/v1/auth/reset-password`

---

### 3.3 Verified Team Management Functions in `src/lib/services/teamService.ts`

- `getProjectMembers(projectId): Promise<ProjectMember[]>` → **Backend Endpoint**: `GET /api/v1/projects/:projectId/members`
- `getProjectInvitations(projectId): Promise<ProjectInvitation[]>` → **Backend Endpoint**: `GET /api/v1/projects/:projectId/invitations`
- `inviteProjectMember(projectId, email, role, invitedByName): Promise<{ success, invitation, error }>` → **Backend Endpoint**: `POST /api/v1/projects/:projectId/invite`
- `updateMemberRole(memberId, newRole): Promise<{ success, error }>` → **Backend Endpoint**: `PATCH /api/v1/members/:memberId`
- `removeProjectMember(memberId): Promise<{ success }>` → **Backend Endpoint**: `DELETE /api/v1/members/:memberId`
- `createProject(name, description, category, ownerName): Promise<{ success, project, error }>` → **Backend Endpoint**: `POST /api/v1/projects`

---

## 4. API CONTRACT DOCUMENTATION

The following table documents verified and proposed API endpoint contracts required by the frontend.

| Operation Name | Frontend Function | HTTP Method | Endpoint Path | Status / Header Requirements |
| :--- | :--- | :--- | :--- | :--- |
| **Get Meetings** | `getMeetings()` | `GET` | `/api/v1/meetings` | `PROPOSED` | Bearer Auth Header |
| **Get Meeting Details** | `getMeetingById(id)` | `GET` | `/api/v1/meetings/:id` | `PROPOSED` | Bearer Auth Header |
| **Upload Meeting Audio** | `uploadMeeting(file)` | `POST` | `/api/v1/meetings/upload` | `PROPOSED` | `multipart/form-data` |
| **Process Meeting AI** | `processMeeting(id)` | `POST` | `/api/v1/meetings/:id/process` | `PROPOSED` | Async Worker Job |
| **Get Meeting Analysis** | `getMeetingAnalysis(id)`| `GET` | `/api/v1/meetings/:id/analysis` | `PROPOSED` | Returns raw extracted items |
| **Commit Graph Extractions**| `confirmAllMeetingExtractions(id)` | `POST` | `/api/v1/meetings/:id/commit-graph` | `PROPOSED` | Neo4j & DB Transaction |
| **Get Tasks** | `getTasks()` | `GET` | `/api/v1/tasks` | `PROPOSED` | Bearer Auth Header |
| **Get Task Details** | `getTaskDetails(id)` | `GET` | `/api/v1/tasks/:id` | `PROPOSED` | Bearer Auth Header |
| **Get Task History** | `getTaskHistory(id)` | `GET` | `/api/v1/tasks/:id/history` | `PROPOSED` | Returns temporal history array |
| **Get Project Graph** | `getProjectGraph(id)` | `GET` | `/api/v1/projects/:id/graph` | `PROPOSED` | Returns `{ nodes, edges }` |
| **User Sign In** | `signIn(email, pass)` | `POST` | `/api/v1/auth/login` | `PROPOSED` | Returns JWT Bearer token |
| **User Sign Up** | `signUp(name, email, pass)`| `POST` | `/api/v1/auth/register` | `PROPOSED` | Returns JWT Bearer token |
| **Google OAuth Sign In** | `signInWithGoogle()` | `POST` | `/api/v1/auth/google` | `PROPOSED` | OAuth2 Code Exchange |
| **Get Project Members** | `getProjectMembers(id)` | `GET` | `/api/v1/projects/:id/members` | `PROPOSED` | Bearer Auth Header |
| **Invite Team Member** | `inviteProjectMember(...)` | `POST` | `/api/v1/projects/:id/invite` | `PROPOSED` | Sends email invitation |
| **Update Member Role** | `updateMemberRole(id, role)`| `PATCH` | `/api/v1/members/:id` | `PROPOSED` | Requires Admin/Owner role |
| **Create Project** | `createProject(...)` | `POST` | `/api/v1/projects` | `PROPOSED` | Assigns creator as Owner |

---

## 5. DATA TYPES AND SCHEMAS

The exact TypeScript interfaces exported by [src/lib/types/index.ts](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/lib/types/index.ts) are documented below.

### 5.1 Enforced Task Status Enum
The frontend strictly uses these **6 task statuses**. Do not alter or rename them:

```ts
export type TaskStatus =
  | "Assigned"
  | "In Progress"
  | "Delayed"
  | "Blocked"
  | "Completed"
  | "Reopened";
```

### 5.2 Primary Entity Interfaces

```ts
export interface Task {
  task_id: string;             // e.g. "TSK-101"
  project_id: string;          // e.g. "PRJ-101"
  task_name: string;           // e.g. "Implement OAuth2 SSO Login Module"
  owner: string;               // Extracted owner (e.g. "Rahul Sharma" or "Not identified")
  deadline: string;            // ISO date or string (e.g. "2026-09-22" or "Not specified")
  status: TaskStatus;          // Canonical current status
  meeting_id: string;          // Most recent associated meeting ID
  meeting_date: string;        // Date of most recent update
  description?: string;        // Optional detailed task description
  dependencies?: string[];     // Optional array of task dependency names
  project_name?: string;       // Display project title
  meeting_title?: string;      // Display meeting title
}

export interface Meeting {
  meeting_id: string;          // e.g. "MTG-001"
  project_id: string;          // e.g. "PRJ-101"
  meeting_title: string;       // e.g. "Sprint Kickoff Sync"
  meeting_date: string;        // e.g. "2026-09-10"
  duration_minutes: number;    // e.g. 45
  transcript: string;          // Full text transcript with speaker timestamps
  processing_status?: "Completed" | "Processing" | "Queued";
  summary?: string;            // AI executive summary
  decisions?: string[];        // Array of key decisions
  project_name?: string;
  extracted_tasks_count?: number;
}

export interface TaskHistoryEntry {
  task_id: string;                     // Canonical task ID
  meeting_id: string;                  // Meeting ID where state change occurred
  meeting_date: string;                // Date of meeting
  previous_status: TaskStatus | null;  // Previous status (null if initial assignment)
  new_status: TaskStatus;              // Updated status
  update_description: string;          // Rationale note extracted from transcript
}

export interface TaskHistoryItem extends TaskHistoryEntry {
  history_id?: string;
  task_name?: string;
  meeting_title?: string;
  update_summary?: string;
  updated_by?: string;                 // e.g. "Multi-Agent AI Extractor"
}

export interface Project {
  project_id: string;          // e.g. "PRJ-101"
  project_name: string;        // e.g. "Nexus AI Core Gateway"
  description: string;
  status: "Active" | "Completed" | "On Hold";
  created_date: string;
  lead: string;                // Project Owner name
  total_tasks?: number;
  completed_tasks?: number;
  blocked_tasks?: number;
}

export interface User {
  id: string;
  full_name: string;
  email: string;
  avatar_url?: string;
  created_at?: string;
}

export type ProjectRole =
  | "Project Owner"
  | "Admin"
  | "Project Manager"
  | "Member"
  | "Viewer";

export interface ProjectMember {
  member_id: string;
  project_id: string;
  user_id: string;
  full_name: string;
  email: string;
  role: ProjectRole;
  joined_date: string;
  status: "Active" | "Pending Acceptance";
  avatar_url?: string;
}

export interface ExtractedTask {
  extraction_id: string;
  task_name: string;
  identified_owner: string;            // Extracted name OR "Not identified"
  deadline: string;                    // Extracted date OR "Not specified"
  proposed_status: TaskStatus;
  confidence_score: number;            // 0 - 100
  needs_review: boolean;
  matched_existing_task_id: string | null;
  confirmed: boolean;
  meeting_id: string;
}

export interface MeetingAnalysis {
  meeting_id: string;
  meeting_title: string;
  meeting_date: string;
  participants: string[];
  extracted_tasks: ExtractedTask[];
  decisions: string[];
  progress_updates: string[];
  blockers: string[];
  dependencies: string[];
  status: "Pending Review" | "Confirmed";
}

export interface GraphNode {
  id: string;                          // Node ID (e.g. "prj-101", "mtg-001", "tsk-101")
  label: string;                       // Display text
  type: "project" | "meeting" | "task" | "owner";
  status?: TaskStatus;                 // Status if type === "task"
  details?: string;                    // Tooltip details string
  x?: number;                          // Canvas X coordinate
  y?: number;                          // Canvas Y coordinate
}

export interface GraphEdge {
  id: string;                          // Edge ID
  source: string;                      // Source node ID
  target: string;                      // Target node ID
  label: string;                       // Relationship label (e.g. "HAS_MEETING", "IDENTIFIED", "COMPLETED")
}
```

---

## 6. MEETING AUDIO AND AI/ML INTEGRATION SPECIFICATION

### 6.1 Audio Upload Interface
- **Component**: [MeetingUploadModal.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/meetings/MeetingUploadModal.tsx)
- **Supported Extensions**: `.mp3`, `.wav`, `.m4a`, `.aac`, `.txt`, `.json`.
- **Max File Size**: 100 MB.
- **Payload Format**: `multipart/form-data` with fields:
  - `file`: Binary audio or text file.
  - `meeting_title`: string.
  - `project_id`: string.
  - `meeting_date`: string (YYYY-MM-DD).

### 6.2 AI Capabilities Required from Member 3 (AI/ML Developer)
1. **Speech-to-Text (STT)**: Transcribe meeting audio into indexed timestamped utterances `[MM:SS] Speaker Name: Utterance`.
2. **Speaker Diarization**: Identify unique speaker tracks and map them to participant names when mentioned in context.
3. **Task Extraction**: Extract action items mentioned in transcript.
4. **Task Owner Identification**: Extract assigned person directly from speech (e.g. *"Rahul will build the login module"* → `owner: "Rahul Sharma"`).
   - **Fallback Rule**: If transcript mentions a task without specifying an owner, AI **must** return `identified_owner: "Not identified"` or `"Unknown"`. Do NOT invent owners.
5. **Deadline Extraction**: Extract completion commitments (e.g. *"by Friday"* → `deadline: "2026-09-22"`).
   - **Fallback Rule**: If deadline is unmentioned, AI **must** return `deadline: "Not specified"`.
6. **Confidence & Review Indicators**: Return `confidence_score` (0-100). If confidence < 75% or task match is ambiguous, set `needs_review: true`.
7. **Task Identity Resolution Across Meetings**:
   - Compare extracted task embedding against existing canonical tasks in PostgreSQL.
   - If similarity score > 0.85, set `matched_existing_task_id: "TSK-101"` (maps state transition).
   - If similarity is low, set `matched_existing_task_id: null` (creates new canonical task).

---

## 7. DATABASE AND KNOWLEDGE GRAPH INTEGRATION SPECIFICATION

### 7.1 Relational Database Schema Requirements (PostgreSQL/SQLite)
Member 2 (Backend & Database Developer) must implement the following relational tables:

- `users` (`id`, `full_name`, `email`, `password_hash`, `created_at`)
- `projects` (`project_id`, `project_name`, `description`, `status`, `created_date`, `lead_user_id`)
- `project_members` (`member_id`, `project_id`, `user_id`, `role`, `joined_date`, `status`)
- `meetings` (`meeting_id`, `project_id`, `meeting_title`, `meeting_date`, `duration_minutes`, `transcript`, `summary`)
- `tasks` (`task_id`, `project_id`, `task_name`, `owner`, `deadline`, `status`, `latest_meeting_id`, `created_at`)
- `task_histories` (`history_id`, `task_id`, `meeting_id`, `meeting_date`, `previous_status`, `new_status`, `update_description`, `updated_by`)
- `task_dependencies` (`dependency_id`, `task_id`, `depends_on_task_id`)

### 7.2 Neo4j Knowledge Graph Requirements
Member 3 & Member 2 must connect the Neo4j Knowledge Graph. The frontend visualizer ([KnowledgeGraphView.tsx](file:///c:/Users/ASUS/OneDrive/Documents/Desktop/AI-Meeting-Action-Tracker/frontend/src/components/knowledge-graph/KnowledgeGraphView.tsx)) expects nodes and edges in the following structure:

#### Node Labels:
- `:Project` (properties: `id`, `label`, `details`)
- `:Meeting` (properties: `id`, `label`, `details`)
- `:Task` (properties: `id`, `label`, `status`, `details`)
- `:Owner` (properties: `id`, `label`, `details`)

#### Relationship Types:
- `(:Project)-[:HAS_MEETING]->(:Meeting)`
- `(:Meeting)-[:IDENTIFIED]->(:Task)`
- `(:Meeting)-[:UPDATED_STATE]->(:Task)`
- `(:Meeting)-[:COMPLETED]->(:Task)`
- `(:Task)-[:ASSIGNED_TO]->(:Owner)`
- `(:Task)-[:DEPENDS_ON]->(:Task)`
- `(:Task)-[:BLOCKED_BY]->(:Meeting)`

#### Sample Cypher Query Expected from Backend Endpoint (`GET /api/v1/projects/:id/graph`):
```cypher
MATCH (p:Project {id: $projectId})-[r:HAS_MEETING]->(m:Meeting)
OPTIONAL MATCH (m)-[t_rel]->(t:Task)
OPTIONAL MATCH (t)-[a:ASSIGNED_TO]->(o:Owner)
RETURN p, m, t, o, r, t_rel, a
```

---

## 8. INTEGRATION REQUIREMENTS CHECKLISTS FOR TEAMMATES

### 8.1 Backend and Database Developer Checklist (Member 2)
- [ ] Implement FastAPI server running at `http://localhost:8000/api/v1`.
- [ ] Implement CORS middleware allowing origins `http://localhost:5173` and `http://localhost:3000`.
- [ ] Implement JWT Bearer token authentication middleware for protected routes.
- [ ] Create PostgreSQL database migrations matching `User`, `Project`, `ProjectMember`, `Meeting`, `Task`, `TaskHistoryEntry` schemas.
- [ ] Implement REST endpoints:
  - `POST /api/v1/auth/login`, `POST /api/v1/auth/register`, `GET /api/v1/auth/me`
  - `GET /api/v1/projects`, `POST /api/v1/projects`, `GET /api/v1/projects/:id/members`, `POST /api/v1/projects/:id/invite`
  - `GET /api/v1/meetings`, `POST /api/v1/meetings/upload`, `GET /api/v1/meetings/:id`
  - `GET /api/v1/tasks`, `GET /api/v1/tasks/:id`, `GET /api/v1/tasks/:id/history`
  - `GET /api/v1/projects/:id/graph` (Neo4j Cypher query execution)
- [ ] Provide auto-generated OpenAPI documentation at `http://localhost:8000/docs`.

### 8.2 AI/ML Developer Checklist (Member 3)
- [ ] Implement Whisper STT pipeline for audio file transcription.
- [ ] Implement speaker diarization to extract speaker names from conversation context.
- [ ] Implement Multi-Agent LLM extraction prompt pipeline to output `ExtractedTask[]` with `confidence_score` and `needs_review` flags.
- [ ] Enforce fallback rules: output `identified_owner: "Not identified"` if owner is unclear; `deadline: "Not specified"` if unmentioned.
- [ ] Implement vector embedding similarity matcher (pgvector or FAISS) for Task Identity Resolution across sequential meetings.
- [ ] Implement Neo4j graph updater script to commit confirmed nodes (`:Project`, `:Meeting`, `:Task`, `:Owner`) and relationships.

### 8.3 Testing, Integration & Deployment Developer Checklist (Member 4)
- [ ] Create Docker Compose configuration orchestrating FastAPI backend, PostgreSQL, and Neo4j database containers.
- [ ] Implement E2E integration test suite verifying the complete data flow:
  `Login → Create Project → Upload Meeting → AI Extraction → Review & Confirm → Graph Update`.
- [ ] Verify CORS, environment variable injection, and production Vite bundle build (`npm run build`).

---

## 9. REQUIRED END-TO-END DATA FLOW

```
[User Browser]
      |
      | 1. Submit Meeting Audio + Title (MeetingUploadModal)
      v
[FastAPI Backend (/api/v1/meetings/upload)]
      |
      | 2. Save binary file & insert meeting record (status="Queued")
      v
[Whisper STT & AI Worker Pipeline]
      |
      | 3. Transcribe audio + Speaker Diarization
      | 4. Extract Tasks, Owners, Deadlines, Decisions, Blockers
      | 5. Run Task Identity Resolution against pgvector canonical task database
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

## 10. INTEGRATION MAPPING TABLE

| Frontend Page / Component | Frontend Function | Required Operation | Target Backend / AI Module | Expected Input | Expected Output | Current Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LoginView** | `signIn()` | User authentication | FastAPI Auth Endpoint | `{ email, password }` | `{ success, user, token }` | Functional Mock |
| **SignUpView** | `signUp()` | Account registration | FastAPI Auth Endpoint | `{ full_name, email, password }` | `{ success, user, token }` | Functional Mock |
| **OnboardingView** | `createProject()` | Workspace creation | FastAPI Project Endpoint | `{ name, description, category }` | `Project` object (Owner assigned) | Functional Mock |
| **MeetingsView** | `getMeetings()` | Fetch meeting catalog | FastAPI Meeting Endpoint | `header: Bearer token` | `Meeting[]` array | Functional Mock |
| **MeetingUploadModal** | `uploadMeeting()` | Submission of audio file | FastAPI Upload Endpoint | `FormData(file, title, date)` | `{ success, message, meeting_id }` | Functional Mock |
| **MeetingUploadModal** | `processMeeting()` | Trigger AI extraction | AI Multi-Agent Pipeline | `meeting_id` | `{ success, message }` | Functional Mock |
| **MeetingAnalysisResultsView** | `getMeetingAnalysis()` | Fetch raw AI extractions | FastAPI AI Endpoint | `meeting_id` | `MeetingAnalysis` payload | Functional Mock |
| **MeetingAnalysisResultsView** | `confirmAllMeetingExtractions()` | Commit extractions to graph | FastAPI + Neo4j Engine | `meeting_id` | `{ success, message }` | Functional Mock |
| **TasksView** | `getTasks()` | Fetch canonical tasks | FastAPI Task Endpoint | `header: Bearer token` | `Task[]` array | Functional Mock |
| **TaskDetailsView** | `getTaskHistory()` | Fetch temporal history | FastAPI Task History API | `task_id` | `TaskHistoryItem[]` timeline | Functional Mock |
| **KnowledgeGraphView** | `getProjectGraph()` | Fetch graph nodes/edges | FastAPI + Neo4j Cypher API | `project_id` | `{ nodes: GraphNode[], edges: GraphEdge[] }` | Functional Mock |
| **TeamManagementView** | `inviteProjectMember()` | Send member invitation | FastAPI Team API | `{ project_id, email, role }` | `ProjectInvitation` object | Functional Mock |

---

## 11. TEAM CONTRACT AND UNRESOLVED DECISIONS

The development team must formally align on the following decisions before integration:

1. **Base URL**: Confirm backend API root is `http://localhost:8000/api/v1`.
2. **Authentication Header**: Confirm header key is `Authorization: Bearer <token>`.
3. **Date Format Standard**: All dates transferred via API must use ISO 8601 string format (`YYYY-MM-DD`).
4. **Task Status Values**: Strictly preserve the 6 task status strings (`"Assigned"`, `"In Progress"`, `"Delayed"`, `"Blocked"`, `"Completed"`, `"Reopened"`).
5. **Uncertainty Fallbacks**: Unidentified owners must return `"Not identified"` or `"Unknown"`; unspecified deadlines must return `"Not specified"`.
6. **Similarity Threshold**: Confirm pgvector task identity resolution similarity threshold (proposed: `0.85`).
7. **Environment Variable**: Use `VITE_API_BASE_URL` in frontend `.env`.

---

## 12. SAMPLE REQUESTS AND RESPONSES

### 12.1 User Login (`POST /api/v1/auth/login`)
```json
// Request Payload
{
  "email": "alex.rivera@example.com",
  "password": "password123"
}

// Response Payload
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "USR-101",
    "full_name": "Alex Rivera",
    "email": "alex.rivera@example.com",
    "avatar_url": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150"
  }
}
```

### 12.2 Get Meeting Analysis Extractions (`GET /api/v1/meetings/MTG-001/analysis`)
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

### 12.3 Get Task Temporal State Evolution History (`GET /api/v1/tasks/TSK-101/history`)
```json
[
  {
    "task_id": "TSK-101",
    "meeting_id": "MTG-001",
    "meeting_date": "2026-09-10",
    "previous_status": null,
    "new_status": "Assigned",
    "update_description": "Task identified from meeting transcript and assigned to Rahul Sharma with deadline set to Sept 22."
  },
  {
    "task_id": "TSK-101",
    "meeting_id": "MTG-002",
    "meeting_date": "2026-09-13",
    "previous_status": "Assigned",
    "new_status": "In Progress",
    "update_description": "Rahul reported client PKCE auth flow running locally in dev."
  },
  {
    "task_id": "TSK-101",
    "meeting_id": "MTG-003",
    "meeting_date": "2026-09-16",
    "previous_status": "In Progress",
    "new_status": "Blocked",
    "update_description": "Work blocked because backend user auth endpoint is missing and returning 404 errors."
  },
  {
    "task_id": "TSK-101",
    "meeting_id": "MTG-004",
    "meeting_date": "2026-09-19",
    "previous_status": "Blocked",
    "new_status": "Completed",
    "update_description": "Backend endpoint deployed and verified. OAuth token exchange verified successfully."
  }
]
```

---

## 13. REPOSITORY AND ENVIRONMENT REQUIREMENTS

### 13.1 Installation & Startup Commands
```bash
# 1. Install frontend dependencies
cd frontend
npm install

# 2. Run local Vite development server
npm run dev

# 3. Build production bundle (TypeScript & Vite validation)
npm run build
```

### 13.2 Frontend Environment Configuration (`.env`)
Create a `.env` file inside `frontend/` for production backend hookup:

```env
# Production FastAPI Backend Base URL
VITE_API_BASE_URL=http://localhost:8000/api/v1

# Optional WebSockets URL for real-time transcript streaming
VITE_WS_BASE_URL=ws://localhost:8000/ws
```

---

## 14. PRACTICAL INTEGRATION SEQUENCE

To successfully connect the completed frontend to backend and AI/ML modules, teammates should follow this sequential rollout order:

```
  Step 1: Confirm shared API contracts & CORS configuration
    |
  Step 2: Deploy FastAPI authentication endpoints (/api/v1/auth/login, /register)
    |
  Step 3: Connect Project & Team Membership CRUD APIs (/api/v1/projects)
    |
  Step 4: Connect Meeting upload & raw storage (/api/v1/meetings/upload)
    |
  Step 5: Integrate Whisper STT & Multi-Agent LLM extraction pipeline (/api/v1/meetings/:id/process)
    |
  Step 6: Connect AI Extraction Review screen (/api/v1/meetings/:id/analysis)
    |
  Step 7: Connect Task Identity Resolution & Temporal History update APIs (/api/v1/tasks/:id/history)
    |
  Step 8: Connect Neo4j Knowledge Graph Cypher query endpoint (/api/v1/projects/:id/graph)
    |
  Step 9: Run E2E integration test suite across the full user journey
```

---

*Document generated from authoritative codebase inspection of AI Meeting Action Tracker.*  
*Frontend lead sign-off ready for team implementation.*
