export type TaskStatus =
  | "Assigned"
  | "In Progress"
  | "Delayed"
  | "Blocked"
  | "Completed"
  | "Reopened";

export interface Task {
  task_id: string;
  project_id: string;
  task_name: string;
  owner: string;
  deadline: string;
  status: TaskStatus;
  meeting_id: string;
  meeting_date: string;
  description?: string;
  dependencies?: string[];
  project_name?: string;
  meeting_title?: string;
}

export interface Meeting {
  meeting_id: string;
  project_id: string;
  meeting_title: string;
  meeting_date: string;
  duration_minutes: number;
  transcript: string;
  processing_status?: "Completed" | "Processing" | "Queued";
  summary?: string;
  decisions?: string[];
  project_name?: string;
  extracted_tasks_count?: number;
}

export interface TaskHistoryEntry {
  task_id: string;
  meeting_id: string;
  meeting_date: string;
  previous_status: TaskStatus | null;
  new_status: TaskStatus;
  update_description: string;
}

export interface TaskHistoryItem extends TaskHistoryEntry {
  history_id?: string;
  task_name?: string;
  meeting_title?: string;
  update_summary?: string;
  updated_by?: string;
}

export interface Project {
  project_id: string;
  project_name: string;
  description: string;
  status: "Active" | "Completed" | "On Hold";
  created_date: string;
  lead: string;
  total_tasks?: number;
  completed_tasks?: number;
  blocked_tasks?: number;
}

export interface GraphNode {
  id: string;
  label: string;
  type: "project" | "meeting" | "task" | "owner";
  status?: TaskStatus;
  details?: string;
  x?: number;
  y?: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}

// User & Authentication Types
export interface User {
  id: string;
  full_name: string;
  email: string;
  avatar_url?: string;
  created_at?: string;
}

// Project Roles & Team Membership Types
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

export interface ProjectInvitation {
  invitation_id: string;
  project_id: string;
  project_name: string;
  email: string;
  role: ProjectRole;
  invited_by: string;
  sent_date: string;
  status: "Pending" | "Accepted" | "Declined";
}

// Meeting AI Extraction & Review Types
export interface ExtractedTask {
  extraction_id: string;
  task_name: string;
  identified_owner: string; // e.g. "Rahul Sharma", "Priya Patel", or "Not identified" / "Unknown"
  deadline: string; // e.g. "2026-09-25" or "Not specified"
  proposed_status: TaskStatus;
  confidence_score: number; // 0 - 100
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
