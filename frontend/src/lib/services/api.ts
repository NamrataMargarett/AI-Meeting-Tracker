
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

export const API_CONFIG = {
  BASE_URL: "https://ai-meeting-tracker-otok.onrender.com/api",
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

const STORAGE_KEY = "ai_tracker_auth_user";

let isDemoMode = false;
let userMeetings: Meeting[] = [];
let userTasks: Task[] = [];
let userProjects: Project[] = [];
let userGraphNodes: GraphNode[] = [];
let userGraphEdges: GraphEdge[] = [];
let pendingAnalyses: Record<string, MeetingAnalysis> = {};

function getCurrentUserId(): number {
  const storedUser = localStorage.getItem(STORAGE_KEY);

  if (!storedUser) {
    throw new Error("Please sign in before continuing.");
  }

  const user = JSON.parse(storedUser);
  const userId = Number(user.id);

  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error("Invalid user session. Please sign in again.");
  }

  return userId;
}

async function getResponseError(response: Response): Promise<string> {
  try {
    const data = await response.json();
    return data.detail || JSON.stringify(data);
  } catch {
    return response.statusText || "Unknown server error";
  }
}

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

  if (!response.ok) {
    throw new Error(`Could not load meetings: ${await getResponseError(response)}`);
  }

  const result = await response.json();
  const data = Array.isArray(result) ? result : result.value || [];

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
  if (isDemoMode) return [...MOCK_TASKS];
  return [...userTasks];
}

export async function getTaskDetails(taskId: string): Promise<Task | null> {
  const pool = isDemoMode ? MOCK_TASKS : userTasks;
  return pool.find((t) => t.task_id === taskId) || null;
}

export async function getTaskHistory(taskId: string): Promise<TaskHistoryItem[]> {
  if (isDemoMode) {
    return MOCK_TASK_HISTORIES[taskId] || [];
  }

  return userTasks
    .filter((t) => t.task_id === taskId)
    .map((t, idx) => ({
      history_id: `HIS-${t.task_id}-${idx}`,
      task_id: t.task_id,
      task_name: t.task_name,
      meeting_id: t.meeting_id || "MTG-INIT",
      meeting_title: t.meeting_title || "Meeting",
      meeting_date: t.meeting_date || "",
      previous_status: null,
      new_status: t.status,
      update_description: t.description || "Task extracted from meeting transcript.",
      update_summary: t.description || "Task extracted from meeting transcript.",
      updated_by: "Multi-Agent AI Extractor",
    }));
}

export async function getProjects(): Promise<Project[]> {
  try {
    const userId = getCurrentUserId();

    const response = await fetch(
      `${API_CONFIG.BASE_URL}/projects/?owner_id=${userId}`
    );

    if (!response.ok) {
      throw new Error(await getResponseError(response));
    }

    const data = await response.json();

    const projects = (Array.isArray(data) ? data : data.value || []).map(
      (item: any) => ({
        project_id: String(item.id),
        project_name: item.name,
        description: item.description || "",
        status: "Active" as const,
        created_date: new Date().toISOString().split("T")[0],
        lead: "Project Owner",
        total_tasks: 0,
        completed_tasks: 0,
        blocked_tasks: 0,
      })
    );

    userProjects = projects;
    return projects;
  } catch (error) {
    console.error("Project loading error:", error);
    return [];
  }
}

export async function addUserProject(project: Project): Promise<Project> {
  const userId = getCurrentUserId();

  const response = await fetch(`${API_CONFIG.BASE_URL}/projects/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: project.project_name,
      description: project.description || "",
      owner_id: userId,
    }),
  });

  if (!response.ok) {
    throw new Error(`Project creation failed: ${await getResponseError(response)}`);
  }

  const saved = await response.json();

  const savedProject: Project = {
    ...project,
    project_id: String(saved.id),
    project_name: saved.name,
    description: saved.description || "",
  };

  userProjects = [
    ...userProjects.filter((p) => p.project_id !== savedProject.project_id),
    savedProject,
  ];

  return savedProject;
}

export async function getProjectGraph(
  projectId: string
): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
  if (isDemoMode) {
    return {
      nodes: [...MOCK_GRAPH_NODES],
      edges: [...MOCK_GRAPH_EDGES],
    };
  }

  return {
    nodes: [...userGraphNodes],
    edges: [...userGraphEdges],
  };
}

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

  const userId = getCurrentUserId();

  const projectsResponse = await fetch(
    `${API_CONFIG.BASE_URL}/projects/?owner_id=${userId}`
  );

  if (!projectsResponse.ok) {
    throw new Error(`Could not load projects: ${await getResponseError(projectsResponse)}`);
  }

  const projectsData = await projectsResponse.json();
  const projects = Array.isArray(projectsData)
    ? projectsData
    : projectsData.value || [];

  if (!projects.length) {
    throw new Error("Create a project before uploading a meeting.");
  }

  const response = await fetch(`${API_CONFIG.BASE_URL}/meetings/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: meetingTitle || file.name.replace(/\.[^/.]+$/, ""),
      project_id: Number(projects[0].id),
      transcript,
    }),
  });

  if (!response.ok) {
    throw new Error(`Meeting creation failed: ${await getResponseError(response)}`);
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
    throw new Error(`AI processing failed: ${await getResponseError(response)}`);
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
  if (isDemoMode) {
    return {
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
    };
  }

  return pendingAnalyses[meetingId] || {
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
}

export async function confirmExtractedTask(
  extractionId: string,
  updates?: Partial<ExtractedTask>
): Promise<{ success: boolean; task?: ExtractedTask }> {
  return {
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
      meeting_id: updates?.meeting_id || "MTG-USER",
    },
  };
}

export async function confirmAllMeetingExtractions(
  meetingId: string,
  confirmedTasks?: ExtractedTask[]
): Promise<{ success: boolean; message: string }> {
  const analysis = pendingAnalyses[meetingId];
  const tasksToCommit = confirmedTasks || analysis?.extracted_tasks || [];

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

  const meetingObj = userMeetings.find((m) => m.meeting_id === meetingId);

  if (meetingObj) {
    meetingObj.processing_status = "Completed";
    meetingObj.extracted_tasks_count = tasksToCommit.length;
  }

  return {
    success: true,
    message: `Extracted tasks from ${meetingId} confirmed and added to active project state and Knowledge Graph.`,
  };
}
