import { Task, Meeting, TaskHistoryItem, Project, GraphNode, GraphEdge } from "../types";

export const MOCK_PROJECTS: Project[] = [
  {
    project_id: "PRJ-101",
    project_name: "Nexus AI Core Gateway",
    description: "Multi-agent LLM routing engine with real-time vector memory integration and temporal state graph.",
    status: "Active",
    created_date: "2026-08-01",
    lead: "Rahul Sharma",
    total_tasks: 12,
    completed_tasks: 7,
    blocked_tasks: 2,
  },
  {
    project_id: "PRJ-102",
    project_name: "OmniData Analytics Pipeline",
    description: "Distributed stream ingestion engine for meeting transcripts and real-time task extraction.",
    status: "Active",
    created_date: "2026-08-15",
    lead: "Priya Patel",
    total_tasks: 8,
    completed_tasks: 4,
    blocked_tasks: 1,
  },
  {
    project_id: "PRJ-103",
    project_name: "Quantum UI Workspace",
    description: "High-performance dark glass web workspace with graph memory visualizer.",
    status: "Active",
    created_date: "2026-09-01",
    lead: "Alex Rivera",
    total_tasks: 6,
    completed_tasks: 3,
    blocked_tasks: 0,
  }
];

export const MOCK_MEETINGS: Meeting[] = [
  {
    meeting_id: "MTG-001",
    project_id: "PRJ-101",
    project_name: "Nexus AI Core Gateway",
    meeting_title: "Sprint Kickoff & OAuth2 Architecture Sync",
    meeting_date: "2026-09-10",
    duration_minutes: 45,
    processing_status: "Completed",
    extracted_tasks_count: 3,
    summary: "Aligned on authentication scope and delegated OAuth2 module architecture to Rahul. Priya flagged potential API rate limit dependencies.",
    decisions: [
      "Adopt OAuth2 with JWT for session management",
      "Store temporal graph node dependencies in PostgreSQL + Neo4j shadow schema"
    ],
    transcript: `[00:01] Rahul Sharma: Good morning team. Today we're reviewing the auth layer requirements for Nexus AI.
[00:03] Priya Patel: Thanks Rahul. Have we finalized whether we're supporting third-party identity providers?
[00:05] Rahul Sharma: Yes, we need OAuth2 SSO with Google and GitHub. I will take ownership of the OAuth2 SSO Login Module and aim for a first draft by Friday.
[00:08] Alex Rivera: Awesome. I'll focus on setting up the initial frontend container shell and dark theme design tokens.
[00:12] Kavita Roy: I'll prepare the database migrations for user sessions and API tokens.
[00:20] Rahul Sharma: Perfect. So to confirm, my task is TSK-101: Implement OAuth2 SSO Login Module assigned today.`
  },
  {
    meeting_id: "MTG-002",
    project_id: "PRJ-101",
    project_name: "Nexus AI Core Gateway",
    meeting_title: "Mid-Sprint API & Vector Storage Review",
    meeting_date: "2026-09-13",
    duration_minutes: 50,
    processing_status: "Completed",
    extracted_tasks_count: 4,
    summary: "Reviewed progress on OAuth2 integration and vector indexing. Progress reported as ongoing, but endpoint authorization specs were delayed.",
    decisions: [
      "Use Redis for transient session caching",
      "Require Member 2 endpoint spec before final frontend integration"
    ],
    transcript: `[00:02] Rahul Sharma: Quick status update on TSK-101: OAuth2 Login Module. I have the OAuth client flow running locally in dev.
[00:05] Priya Patel: How is the integration with Member 2's user table endpoints coming along?
[00:07] Rahul Sharma: It is officially In Progress. I've wired up Google OAuth PKCE parameters.
[00:15] Alex Rivera: Great. The UI login card has been designed and is ready to hook into your endpoint.
[00:25] Kavita Roy: I'm currently working on TSK-104: Vector Indexing Schema. It's moving along smoothly.`
  },
  {
    meeting_id: "MTG-003",
    project_id: "PRJ-101",
    project_name: "Nexus AI Core Gateway",
    meeting_title: "Emergency Architecture & Blocker Sync",
    meeting_date: "2026-09-16",
    duration_minutes: 35,
    processing_status: "Completed",
    extracted_tasks_count: 2,
    summary: "Blocker identified on OAuth2 module due to missing backend user authorization endpoints. Work paused pending spec delivery.",
    decisions: [
      "Pause OAuth frontend hookup until auth endpoint contract is finalized by Backend lead",
      "Escalate database schema migration block"
    ],
    transcript: `[00:01] Rahul Sharma: Team, I hit a blocker on TSK-101: OAuth2 SSO Login Module.
[00:03] Priya Patel: What happened?
[00:04] Rahul Sharma: The API integration is currently BLOCKED because Member 2's backend auth endpoint is not ready and returning 404s.
[00:10] Kavita Roy: Apologies, the user schema migration script ran into a deadlock during CI. I will prioritize fixing it today.
[00:18] Alex Rivera: While OAuth is blocked, I will shift focus to building the Knowledge Graph visual canvas.`
  },
  {
    meeting_id: "MTG-004",
    project_id: "PRJ-101",
    project_name: "Nexus AI Core Gateway",
    meeting_title: "Sprint Review & Release Sign-Off",
    meeting_date: "2026-09-19",
    duration_minutes: 60,
    processing_status: "Completed",
    extracted_tasks_count: 5,
    summary: "Backend endpoint blockers resolved. OAuth2 SSO login successfully verified and marked completed. Full system demonstration ready.",
    decisions: [
      "Sign off on Release v1.0 frontend candidate",
      "Schedule demonstration for evaluation panel"
    ],
    transcript: `[00:02] Kavita Roy: Good news everyone, the user auth endpoints are deployed and passing test suites.
[00:06] Rahul Sharma: Excellent! I tested the OAuth token exchange against the live endpoint this morning. TSK-101 is officially Completed!
[00:12] Priya Patel: Fantastic progress. OmniData Pipeline tasks are also 80% complete.
[00:22] Alex Rivera: The frontend graph visualization and temporal timeline views are ready for demo.`
  },
  {
    meeting_id: "MTG-005",
    project_id: "PRJ-102",
    project_name: "OmniData Analytics Pipeline",
    meeting_title: "Stream Ingestion Engine Planning",
    meeting_date: "2026-09-18",
    duration_minutes: 40,
    processing_status: "Completed",
    extracted_tasks_count: 3,
    summary: "Priya assigned streaming task pipeline setup. Identified initial delay risk due to WebSockets latency testing.",
    decisions: [
      "Use WebSockets for live transcript stream push",
      "Implement chunked transcript processing for AI pipeline"
    ],
    transcript: `[00:02] Priya Patel: I am taking lead on TSK-102: Real-time Transcript Stream Ingestion.
[00:10] Alex Rivera: Make sure the event payloads match our shared Task interface definitions!`
  }
];

export const MOCK_TASKS: Task[] = [
  {
    task_id: "TSK-101",
    project_id: "PRJ-101",
    project_name: "Nexus AI Core Gateway",
    task_name: "Implement OAuth2 SSO Login Module",
    owner: "Rahul Sharma",
    deadline: "2026-09-22",
    status: "Completed",
    meeting_id: "MTG-004",
    meeting_date: "2026-09-19",
    meeting_title: "Sprint Review & Release Sign-Off",
    description: "Build secure Google/GitHub OAuth2 authentication with JWT session tokens and PKCE verification.",
    dependencies: ["Backend User Auth Endpoint v1", "JWT Secret Key Config"]
  },
  {
    task_id: "TSK-102",
    project_id: "PRJ-102",
    project_name: "OmniData Analytics Pipeline",
    task_name: "Real-time Transcript Stream Ingestion",
    owner: "Priya Patel",
    deadline: "2026-09-25",
    status: "In Progress",
    meeting_id: "MTG-005",
    meeting_date: "2026-09-18",
    meeting_title: "Stream Ingestion Engine Planning",
    description: "Stream live audio transcription snippets via WebSockets directly into temporal graph queue.",
    dependencies: ["WebSocket Server", "Whisper Speech Engine"]
  },
  {
    task_id: "TSK-103",
    project_id: "PRJ-103",
    project_name: "Quantum UI Workspace",
    task_name: "Interactive Knowledge Graph Visualizer Canvas",
    owner: "Alex Rivera",
    deadline: "2026-09-21",
    status: "Completed",
    meeting_id: "MTG-003",
    meeting_date: "2026-09-16",
    meeting_title: "Emergency Architecture & Blocker Sync",
    description: "Build visual node/edge memory graph displaying relationships between meetings, tasks, and owners.",
    dependencies: ["Mock Graph Dataset", "SVG Canvas Renderer"]
  },
  {
    task_id: "TSK-104",
    project_id: "PRJ-101",
    project_name: "Nexus AI Core Gateway",
    task_name: "Vector Memory Indexing & Schema Migration",
    owner: "Kavita Roy",
    deadline: "2026-09-20",
    status: "Blocked",
    meeting_id: "MTG-003",
    meeting_date: "2026-09-16",
    meeting_title: "Emergency Architecture & Blocker Sync",
    description: "Index transcript embeddings in pgvector and set up temporal graph shadow tables.",
    dependencies: ["PostgreSQL pgvector Extension", "CI/CD Migration Script"]
  },
  {
    task_id: "TSK-105",
    project_id: "PRJ-102",
    project_name: "OmniData Analytics Pipeline",
    task_name: "Temporal Task Identity Resolution Engine",
    owner: "Priya Patel",
    deadline: "2026-09-28",
    status: "Assigned",
    meeting_id: "MTG-005",
    meeting_date: "2026-09-18",
    meeting_title: "Stream Ingestion Engine Planning",
    description: "Multi-agent LLM prompt pipeline to map ambiguous task mentions across meetings to single canonical task IDs.",
    dependencies: ["Multi-Agent Prompt Schema", "Embedding Similarity Matcher"]
  },
  {
    task_id: "TSK-106",
    project_id: "PRJ-101",
    project_name: "Nexus AI Core Gateway",
    task_name: "API Endpoint Authorization & Rate Limiter",
    owner: "Rahul Sharma",
    deadline: "2026-09-19",
    status: "Delayed",
    meeting_id: "MTG-002",
    meeting_date: "2026-09-13",
    meeting_title: "Mid-Sprint API & Vector Storage Review",
    description: "Middleware rate limiter using Redis token bucket strategy for public meeting upload endpoints.",
    dependencies: ["Redis Cluster Config"]
  },
  {
    task_id: "TSK-107",
    project_id: "PRJ-103",
    project_name: "Quantum UI Workspace",
    task_name: "Task State Evolution Vertical Timeline Component",
    owner: "Alex Rivera",
    deadline: "2026-09-22",
    status: "Completed",
    meeting_id: "MTG-004",
    meeting_date: "2026-09-19",
    meeting_title: "Sprint Review & Release Sign-Off",
    description: "Animate temporal task transition nodes with state badges and update summary notes.",
    dependencies: ["Framer Motion Setup"]
  },
  {
    task_id: "TSK-108",
    project_id: "PRJ-101",
    project_name: "Nexus AI Core Gateway",
    task_name: "Meeting Audio Chunk Preprocessor",
    owner: "Kavita Roy",
    deadline: "2026-09-26",
    status: "Reopened",
    meeting_id: "MTG-004",
    meeting_date: "2026-09-19",
    meeting_title: "Sprint Review & Release Sign-Off",
    description: "Format audio chunks to 16kHz WAV mono before dispatching to speech recognition pipeline.",
    dependencies: ["FFmpeg WASM wrapper"]
  }
];

// Temporal state evolution history for TSK-101 (Demonstrates main research focus)
export const MOCK_TASK_HISTORIES: Record<string, TaskHistoryItem[]> = {
  "TSK-101": [
    {
      history_id: "HIS-001",
      task_id: "TSK-101",
      task_name: "Implement OAuth2 SSO Login Module",
      meeting_id: "MTG-001",
      meeting_title: "Sprint Kickoff & OAuth2 Architecture Sync",
      meeting_date: "2026-09-10",
      previous_status: null,
      new_status: "Assigned",
      update_description: "Task identified from meeting transcript and assigned to Rahul Sharma with deadline set to Sept 22.",
      update_summary: "Task identified from meeting transcript and assigned to Rahul Sharma with deadline set to Sept 22.",
      updated_by: "Multi-Agent Extraction Agent"
    },
    {
      history_id: "HIS-002",
      task_id: "TSK-101",
      task_name: "Implement OAuth2 SSO Login Module",
      meeting_id: "MTG-002",
      meeting_title: "Mid-Sprint API & Vector Storage Review",
      meeting_date: "2026-09-13",
      previous_status: "Assigned",
      new_status: "In Progress",
      update_description: "Rahul reported client PKCE auth flow running locally in dev.",
      update_summary: "Rahul reported client PKCE auth flow running locally in dev.",
      updated_by: "Temporal Reconstruction Agent"
    },
    {
      history_id: "HIS-003",
      task_id: "TSK-101",
      task_name: "Implement OAuth2 SSO Login Module",
      meeting_id: "MTG-003",
      meeting_title: "Emergency Architecture & Blocker Sync",
      meeting_date: "2026-09-16",
      previous_status: "In Progress",
      new_status: "Blocked",
      update_description: "Work blocked because backend user auth endpoint is missing and returning 404 errors.",
      update_summary: "Work blocked because backend user auth endpoint is missing and returning 404 errors.",
      updated_by: "Temporal Reconstruction Agent"
    },
    {
      history_id: "HIS-004",
      task_id: "TSK-101",
      task_name: "Implement OAuth2 SSO Login Module",
      meeting_id: "MTG-004",
      meeting_title: "Sprint Review & Release Sign-Off",
      meeting_date: "2026-09-19",
      previous_status: "Blocked",
      new_status: "Completed",
      update_description: "Backend endpoint deployed and verified. OAuth token exchange verified successfully.",
      update_summary: "Backend endpoint deployed and verified. OAuth token exchange verified successfully.",
      updated_by: "Temporal Reconstruction Agent"
    }
  ],
  "TSK-102": [
    {
      history_id: "HIS-101",
      task_id: "TSK-102",
      task_name: "Real-time Transcript Stream Ingestion",
      meeting_id: "MTG-005",
      meeting_date: "2026-09-18",
      meeting_title: "Stream Ingestion Engine Planning",
      previous_status: null,
      new_status: "Assigned",
      update_description: "Task extracted and assigned to Priya Patel.",
      update_summary: "Task extracted and assigned to Priya Patel.",
      updated_by: "Multi-Agent Extraction Agent"
    },
    {
      history_id: "HIS-102",
      task_id: "TSK-102",
      task_name: "Real-time Transcript Stream Ingestion",
      meeting_id: "MTG-005",
      meeting_date: "2026-09-18",
      meeting_title: "Stream Ingestion Engine Planning",
      previous_status: "Assigned",
      new_status: "In Progress",
      update_description: "Priya initiated WebSocket pipeline implementation.",
      update_summary: "Priya initiated WebSocket pipeline implementation.",
      updated_by: "Temporal Reconstruction Agent"
    }
  ],
  "TSK-104": [
    {
      history_id: "HIS-201",
      task_id: "TSK-104",
      task_name: "Vector Memory Indexing & Schema Migration",
      meeting_id: "MTG-002",
      meeting_date: "2026-09-13",
      meeting_title: "Mid-Sprint API & Vector Storage Review",
      previous_status: null,
      new_status: "In Progress",
      update_description: "Kavita began schema migration scripts for pgvector.",
      update_summary: "Kavita began schema migration scripts for pgvector.",
      updated_by: "Multi-Agent Extraction Agent"
    },
    {
      history_id: "HIS-202",
      task_id: "TSK-104",
      task_name: "Vector Memory Indexing & Schema Migration",
      meeting_id: "MTG-003",
      meeting_date: "2026-09-16",
      meeting_title: "Emergency Architecture & Blocker Sync",
      previous_status: "In Progress",
      new_status: "Blocked",
      update_description: "Migration deadlock in CI pipeline halted execution.",
      update_summary: "Migration deadlock in CI pipeline halted execution.",
      updated_by: "Temporal Reconstruction Agent"
    }
  ]
};

// Knowledge Graph nodes and edges representation
export const MOCK_GRAPH_NODES: GraphNode[] = [
  { id: "prj-101", label: "Nexus AI Core Gateway", type: "project", details: "Active Project Lead: Rahul Sharma", x: 400, y: 120 },
  
  { id: "mtg-001", label: "MTG-001: Kickoff Sync", type: "meeting", details: "Date: Sept 10 | 3 Tasks Extracted", x: 220, y: 240 },
  { id: "mtg-002", label: "MTG-002: API Sync", type: "meeting", details: "Date: Sept 13 | 4 Tasks Extracted", x: 400, y: 240 },
  { id: "mtg-003", label: "MTG-003: Blocker Sync", type: "meeting", details: "Date: Sept 16 | 2 Tasks Extracted", x: 580, y: 240 },
  { id: "mtg-004", label: "MTG-004: Release Signoff", type: "meeting", details: "Date: Sept 19 | 5 Tasks Extracted", x: 740, y: 240 },

  { id: "tsk-101", label: "TSK-101: OAuth2 SSO Module", type: "task", status: "Completed", details: "Owner: Rahul Sharma | State: Completed", x: 400, y: 400 },
  { id: "tsk-104", label: "TSK-104: Vector Indexing Schema", type: "task", status: "Blocked", details: "Owner: Kavita Roy | State: Blocked", x: 580, y: 400 },
  { id: "tsk-106", label: "TSK-106: API Rate Limiter", type: "task", status: "Delayed", details: "Owner: Rahul Sharma | State: Delayed", x: 220, y: 400 },

  { id: "own-rahul", label: "Rahul Sharma", type: "owner", details: "Frontend / Auth Lead", x: 300, y: 540 },
  { id: "own-kavita", label: "Kavita Roy", type: "owner", details: "Database / Vector Memory Engineer", x: 580, y: 540 }
];

export const MOCK_GRAPH_EDGES: GraphEdge[] = [
  { id: "e1", source: "prj-101", target: "mtg-001", label: "HAS_MEETING" },
  { id: "e2", source: "prj-101", target: "mtg-002", label: "HAS_MEETING" },
  { id: "e3", source: "prj-101", target: "mtg-003", label: "HAS_MEETING" },
  { id: "e4", source: "prj-101", target: "mtg-004", label: "HAS_MEETING" },

  { id: "e5", source: "mtg-001", target: "tsk-101", label: "IDENTIFIED" },
  { id: "e6", source: "mtg-002", target: "tsk-101", label: "UPDATED_STATE" },
  { id: "e7", source: "mtg-003", target: "tsk-101", label: "UPDATED_STATE" },
  { id: "e8", source: "mtg-004", target: "tsk-101", label: "COMPLETED" },

  { id: "e9", source: "mtg-002", target: "tsk-104", label: "IDENTIFIED" },
  { id: "e10", source: "mtg-003", target: "tsk-104", label: "BLOCKED_BY" },

  { id: "e11", source: "tsk-101", target: "own-rahul", label: "ASSIGNED_TO" },
  { id: "e12", source: "tsk-104", target: "own-kavita", label: "ASSIGNED_TO" },
  { id: "e13", source: "tsk-106", target: "own-rahul", label: "ASSIGNED_TO" }
];
