import {
  MOCK_MEETINGS,
  MOCK_TASKS,
  MOCK_TASK_HISTORIES,
  MOCK_PROJECTS,
  MOCK_GRAPH_NODES,
  MOCK_GRAPH_EDGES,
} from "../mock-data";
import {
  Meeting,
  Task,
  TaskHistoryItem,
  Project,
  GraphNode,
  GraphEdge,
  MeetingAnalysis,
  ExtractedTask,
} from "../types";

/**
 * Backend Service Endpoints Configuration
 * TODO (Member 2 & 3): Update BASE_URL when backend API server is deployed.
 */
export const API_CONFIG = {
  BASE_URL: "http://localhost:8000/api",
  ENDPOINTS: {
    MEETINGS: "/meetings",
    TASKS: "/tasks",
    TASK_DETAILS: "/tasks/:taskId",
    UPLOAD_MEETING: "/meetings/upload",
    TASK_HISTORY: "/tasks/:taskId/history",
    KNOWLEDGE_GRAPH: "/projects/:projectId/graph",
    PROJECTS: "/projects",
  },
};

// Internal Reactive State for User Data & Demo Mode
let isDemoMode = false;
let userMeetings: Meeting[] = [];
let userTasks: Task[] = [];
let userProjects: Project[] = [];
let userGraphNodes: GraphNode[] = [];
let userGraphEdges: GraphEdge[] = [];
let pendingAnalyses: Record<string, MeetingAnalysis> = {};

export function setDemoModeState(enabled: boolean) {
  isDemoMode = enabled;
}

export function getDemoModeState(): boolean {
  return isDemoMode;
}

export function resetUserDataState() {
  userMeetings = [];
  userTasks = [];
  userProjects = [];
  userGraphNodes = [];
  userGraphEdges = [];
  pendingAnalyses = {};
  isDemoMode = false;
}

export async function getMeetings(): Promise<Meeting[]> {
  if (isDemoMode) return [...MOCK_MEETINGS];

  const response = await fetch(`${API_CONFIG.BASE_URL}/meetings/`);
  if (!response.ok) throw new Error("Could not load meetings");

  const data = await response.json();

  return data.map((item: any) => ({
    meeting_id: String(item.id),
    project_id: String(item.project_id),
    meeting_title: item.title,
    meeting_date: item.date?.split("T")[0] || "",
    duration_minutes: 0,
    transcript: item.transcript || "",
    processing_status: "Queued" as const,
    extracted_tasks_count: 0,
  }));
}

export async function getMeetingById(meetingId: string): Promise<Meeting | null> {
  const response = await fetch(
    `${API_CONFIG.BASE_URL}/meetings/${meetingId}`
  );

  if (!response.ok) return null;

  const item = await response.json();

  return {
    meeting_id: String(item.id),
    project_id: String(item.project_id),
    meeting_title: item.title,
    meeting_date: item.date?.split("T")[0] || "",
    duration_minutes: 0,
    transcript: item.transcript || "",
    processing_status: "Queued",
  };
}

export async function getTasks(): Promise<Task[]> {
  return new Promise((resolve) => {
    if (isDemoMode) {
      resolve([...MOCK_TASKS]);
    } else {
      resolve([...userTasks]);
    }
  });
}

export async function getTaskDetails(taskId: string): Promise<Task | null> {
  return new Promise((resolve) => {
    const pool = isDemoMode ? MOCK_TASKS : userTasks;
    const task = pool.find((t) => t.task_id === taskId) || null;
    resolve(task);
  });
}

export async function getTaskHistory(taskId: string): Promise<TaskHistoryItem[]> {
  return new Promise((resolve) => {
    if (isDemoMode) {
      const history = MOCK_TASK_HISTORIES[taskId] || [];
      resolve(history);
    } else {
      const history = userTasks
        .filter((t) => t.task_id === taskId)
        .map((t, idx) => ({
          history_id: `HIS-${t.task_id}-${idx}`,
          task_id: t.task_id,
          task_name: t.task_name,
          meeting_id: t.meeting_id || "MTG-INIT",
          meeting_title: t.meeting_title || "Meeting",
          meeting_date: t.meeting_date || "2026-09-20",
          previous_status: null,
          new_status: t.status,
          update_description: t.description || "Task extracted from meeting transcript.",
          update_summary: t.description || "Task extracted from meeting transcript.",
          updated_by: "Multi-Agent AI Extractor",
        }));
      resolve(history);
    }
  });
}

export async function getProjects(): Promise<Project[]> {
  try {
    const response = await fetch("http://localhost:8000/api/projects/");

    if (!response.ok) {
      throw new Error("Failed to load projects");
    }

    const data = await response.json();

    return data.map((item: any) => ({
      project_id: String(item.id),
      project_name: item.name,
      description: item.description || "",
      status: "Active" as const,
      created_date: new Date().toISOString().split("T")[0],
      lead: "Project Owner",
      total_tasks: 0,
      completed_tasks: 0,
      blocked_tasks: 0,
    }));
  } catch (error) {
    console.error("Project loading error:", error);
    return [];
  }
}

export async function addUserProject(project: Project): Promise<Project> {
  return project;
}

export async function getProjectGraph(
  projectId: string
): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
  return new Promise((resolve) => {
    if (isDemoMode) {
      resolve({
        nodes: [...MOCK_GRAPH_NODES],
        edges: [...MOCK_GRAPH_EDGES],
      });
    } else {
      resolve({
        nodes: [...userGraphNodes],
        edges: [...userGraphEdges],
      });
    }
  });
}

/**
 * Upload Meeting Endpoint Logic
 * Validates audio/transcript file, adds to real meeting state as "Pending Review"
 */
export async function uploadMeeting(
  file: File,
  meetingTitle?: string
): Promise<{ success: boolean; message: string; meeting_id: string }> {
  const extension = file.name.toLowerCase();

  if (!extension.endsWith(".txt") && !extension.endsWith(".srt")) {
    throw new Error(
      "For now, upload a .txt or .srt transcript file. Audio/video transcription is not connected yet."
    );
  }

  let transcript = await file.text();

  if (extension.endsWith(".srt")) {
    transcript = transcript
      .replace(/^\d+\s*$/gm, "")
      .replace(/^\d{2}:\d{2}:\d{2},\d{3}\s+-->.*$/gm, "")
      .trim();
  }

  if (!transcript.trim()) {
    throw new Error("The transcript file is empty.");
  }

  const projectsResponse = await fetch(
    `${API_CONFIG.BASE_URL}/projects/`
  );

  if (!projectsResponse.ok) {
    throw new Error("Could not load projects.");
  }

  const projects = await projectsResponse.json();

  if (!projects.length) {
    throw new Error("Create a project before uploading a meeting.");
  }

  const response = await fetch(
    `${API_CONFIG.BASE_URL}/meetings/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: meetingTitle || file.name.replace(/\.[^/.]+$/, ""),
        project_id: Number(projects[0].id),
        transcript,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Meeting creation failed: ${error}`);
  }

  const meeting = await response.json();

  userMeetings = [
    {
      meeting_id: String(meeting.id),
      project_id: String(meeting.project_id),
      meeting_title: meeting.title,
      meeting_date: meeting.date?.split("T")[0] || "",
      duration_minutes: 0,
      transcript: meeting.transcript || transcript,
      processing_status: "Queued",
      extracted_tasks_count: 0,
    },
    ...userMeetings,
  ];

  return {
    success: true,
    message: "Transcript saved successfully.",
    meeting_id: String(meeting.id),
  };
}

export async function processMeeting(
  meetingId: string
): Promise<{ success: boolean; message: string }> {
  const response = await fetch(
    `${API_CONFIG.BASE_URL}/meetings/${meetingId}/process`,
    { method: "POST" }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`AI processing failed: ${error}`);
  }

  const result = await response.json();
  const meeting = await getMeetingById(meetingId);
  const raw = result.analysis || {};

  pendingAnalyses[meetingId] = {
    meeting_id: meetingId,
    meeting_title: meeting?.meeting_title || "Meeting",
    meeting_date: meeting?.meeting_date || "",
    participants: raw.participants || [],
    extracted_tasks: raw.extracted_tasks || raw.tasks || [],
    decisions: raw.decisions || [],
    progress_updates: raw.progress_updates || [],
    blockers: raw.blockers || [],
    dependencies: raw.dependencies || [],
    status: "Pending Review",
  } as MeetingAnalysis;

  const found = userMeetings.find(
    (item) => item.meeting_id === meetingId
  );

  if (found) found.processing_status = "Completed";

  return {
    success: true,
    message: result.message || "AI processing completed.",
  };
}

export async function getMeetingAnalysis(meetingId: string): Promise<MeetingAnalysis> {
  return new Promise((resolve) => {
    if (isDemoMode) {
      resolve({
        meeting_id: meetingId,
        meeting_title: "Sprint Kickoff & OAuth2 Architecture Sync",
        meeting_date: "2026-09-10",
        participants: ["Rahul Sharma", "Priya Patel", "Alex Rivera", "Kavita Roy"],
        extracted_tasks: [
          {
            extraction_id: "EXT-101",
            task_name: "Implement OAuth2 SSO Login Module",
            identified_owner: "Rahul Sharma",
            deadline: "2026-09-22",
            proposed_status: "Assigned",
            confidence_score: 95,
            needs_review: false,
            matched_existing_task_id: "TSK-101",
            confirmed: false,
            meeting_id: meetingId,
          },
          {
            extraction_id: "EXT-102",
            task_name: "Setup Initial Vector Indexing Schema",
            identified_owner: "Not identified",
            deadline: "Not specified",
            proposed_status: "Assigned",
            confidence_score: 65,
            needs_review: true,
            matched_existing_task_id: null,
            confirmed: false,
            meeting_id: meetingId,
          },
        ],
        decisions: ["Adopt OAuth2 with JWT for session management"],
        progress_updates: ["Rahul Sharma completed PKCE auth flow locally"],
        blockers: ["Backend Auth endpoint returns 404"],
        dependencies: ["TSK-101 depends on Backend User Auth Endpoint v1"],
        status: "Pending Review",
      });
    } else {
      const analysis = pendingAnalyses[meetingId] || {
        meeting_id: meetingId,
        meeting_title: "Uploaded Meeting",
        meeting_date: new Date().toISOString().split("T")[0],
        participants: ["Not identified"],
        extracted_tasks: [],
        decisions: [],
        progress_updates: [],
        blockers: [],
        dependencies: [],
        status: "Pending Review",
      };
      resolve(analysis);
    }
  });
}

export async function confirmExtractedTask(
  extractionId: string,
  updates?: Partial<ExtractedTask>
): Promise<{ success: boolean; task?: ExtractedTask }> {
  return new Promise((resolve) => {
    resolve({
      success: true,
      task: {
        extraction_id: extractionId,
        task_name: updates?.task_name || "Confirmed Task",
        identified_owner: updates?.identified_owner || "Not identified",
        deadline: updates?.deadline || "Not specified",
        proposed_status: updates?.proposed_status || "Assigned",
        confidence_score: 100,
        needs_review: false,
        matched_existing_task_id: null,
        confirmed: true,
        meeting_id: "MTG-USER",
      },
    });
  });
}

export async function confirmAllMeetingExtractions(
  meetingId: string,
  confirmedTasks?: ExtractedTask[]
): Promise<{ success: boolean; message: string }> {
  return new Promise((resolve) => {
    const analysis = pendingAnalyses[meetingId];
    const tasksToCommit = confirmedTasks || analysis?.extracted_tasks || [];

    // Convert confirmed extractions into real project tasks
    tasksToCommit.forEach((ext, idx) => {
      const newTask: Task = {
        task_id: `TSK-${Date.now().toString().slice(-4)}-${idx + 1}`,
        project_id: userProjects[0]?.project_id || "PRJ-USER",
        project_name: userProjects[0]?.project_name || "My Active AI Project",
        task_name: ext.task_name,
        owner: ext.identified_owner,
        deadline: ext.deadline,
        status: ext.proposed_status || "Assigned",
        meeting_id: meetingId,
        meeting_date: new Date().toISOString().split("T")[0],
        meeting_title: analysis?.meeting_title || "Uploaded Meeting",
        description: `Task extracted from meeting ${meetingId}.`,
        dependencies: [],
      };
      userTasks = [newTask, ...userTasks];

      // Add task node & edge to user Knowledge Graph
      const tskNodeId = `node-tsk-${newTask.task_id}`;
      userGraphNodes.push({
        id: tskNodeId,
        label: `${newTask.task_id}: ${newTask.task_name}`,
        type: "task",
        status: newTask.status,
        details: `Owner: ${newTask.owner} | Deadline: ${newTask.deadline}`,
        x: 350 + idx * 150,
        y: 350,
      });

      if (userProjects[0]) {
        userGraphNodes.push({
          id: `node-prj-${userProjects[0].project_id}`,
          label: userProjects[0].project_name,
          type: "project",
          details: `Lead: ${userProjects[0].lead}`,
          x: 400,
          y: 120,
        });

        userGraphEdges.push({
          id: `edge-${Date.now()}-${idx}`,
          source: `node-prj-${userProjects[0].project_id}`,
          target: tskNodeId,
          label: "IDENTIFIED",
        });
      }
    });

    // Update meeting status to Completed
    const meetingObj = userMeetings.find((m) => m.meeting_id === meetingId);
    if (meetingObj) {
      meetingObj.processing_status = "Completed";
      meetingObj.extracted_tasks_count = tasksToCommit.length;
    }

    resolve({
      success: true,
      message: `Extracted tasks from ${meetingId} confirmed and added to active project state and Knowledge Graph.`,
    });
  });
}

