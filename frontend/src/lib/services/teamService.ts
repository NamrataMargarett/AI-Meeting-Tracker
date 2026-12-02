import { ProjectMember, ProjectInvitation, ProjectRole, Project } from "../types";
import { getDemoModeState } from "./api";
import { getCurrentUser } from "./authService";

/**
 * Team & Project Role Management Service
 * Supports explicit Demo Mode toggle vs Genuinely Empty State.
 */

const MOCK_MEMBERS: ProjectMember[] = [
  {
    member_id: "MBR-001",
    project_id: "PRJ-101",
    user_id: "USR-101",
    full_name: "Rahul Sharma",
    email: "rahul.sharma@example.edu",
    role: "Project Owner",
    joined_date: "2026-08-01",
    status: "Active",
  },
  {
    member_id: "MBR-002",
    project_id: "PRJ-101",
    user_id: "USR-102",
    full_name: "Priya Patel",
    email: "priya.patel@example.edu",
    role: "Admin",
    joined_date: "2026-08-05",
    status: "Active",
  },
  {
    member_id: "MBR-003",
    project_id: "PRJ-101",
    user_id: "USR-103",
    full_name: "Kavita Roy",
    email: "kavita.roy@example.edu",
    role: "Project Manager",
    joined_date: "2026-08-10",
    status: "Active",
  },
  {
    member_id: "MBR-004",
    project_id: "PRJ-101",
    user_id: "USR-104",
    full_name: "Alex Rivera",
    email: "alex.rivera@example.edu",
    role: "Member",
    joined_date: "2026-08-12",
    status: "Active",
  },
];

const MOCK_INVITATIONS: ProjectInvitation[] = [
  {
    invitation_id: "INV-001",
    project_id: "PRJ-101",
    project_name: "Nexus AI Core Gateway",
    email: "sarah.chen@example.edu",
    role: "Viewer",
    invited_by: "Rahul Sharma",
    sent_date: "2026-09-15",
    status: "Pending",
  },
];

let userMembersState: ProjectMember[] = [];
let userInvitationsState: ProjectInvitation[] = [];

export async function getProjectMembers(projectId: string): Promise<ProjectMember[]> {
  return new Promise((resolve) => {
    setTimeout(async () => {
      if (getDemoModeState()) {
        resolve([...MOCK_MEMBERS]);
      } else {
        if (userMembersState.length === 0) {
          const user = await getCurrentUser();
          const currentUserMember: ProjectMember = {
            member_id: `MBR-USER-1`,
            project_id: projectId || "PRJ-USER",
            user_id: user?.id || "USR-USER",
            full_name: user?.full_name || "Current User",
            email: user?.email || "user@example.com",
            role: "Project Owner",
            joined_date: new Date().toISOString().split("T")[0],
            status: "Active",
          };
          userMembersState = [currentUserMember];
        }
        resolve([...userMembersState]);
      }
    }, 150);
  });
}

export async function getProjectInvitations(projectId: string): Promise<ProjectInvitation[]> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (getDemoModeState()) {
        resolve([...MOCK_INVITATIONS]);
      } else {
        resolve([...userInvitationsState]);
      }
    }, 150);
  });
}

export async function inviteProjectMember(
  projectId: string,
  email: string,
  role: ProjectRole,
  invitedByName: string = "Project Owner"
): Promise<{ success: boolean; invitation?: ProjectInvitation; error?: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (!email || !email.includes("@")) {
        resolve({ success: false, error: "Valid email address is required." });
        return;
      }
      const newInv: ProjectInvitation = {
        invitation_id: `INV-${Math.floor(100 + Math.random() * 900)}`,
        project_id: projectId,
        project_name: "Active AI Project",
        email: email.toLowerCase().trim(),
        role,
        invited_by: invitedByName,
        sent_date: new Date().toISOString().split("T")[0],
        status: "Pending",
      };
      if (getDemoModeState()) {
        MOCK_INVITATIONS.unshift(newInv);
      } else {
        userInvitationsState.unshift(newInv);
      }
      resolve({ success: true, invitation: newInv });
    }, 350);
  });
}

export async function updateMemberRole(
  memberId: string,
  newRole: ProjectRole
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (getDemoModeState()) {
        const found = MOCK_MEMBERS.find((m) => m.member_id === memberId);
        if (found) found.role = newRole;
      } else {
        userMembersState = userMembersState.map((m) =>
          m.member_id === memberId ? { ...m, role: newRole } : m
        );
      }
      resolve({ success: true });
    }, 250);
  });
}

export async function removeProjectMember(memberId: string): Promise<{ success: boolean }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (getDemoModeState()) {
        const idx = MOCK_MEMBERS.findIndex((m) => m.member_id === memberId);
        if (idx !== -1) MOCK_MEMBERS.splice(idx, 1);
      } else {
        userMembersState = userMembersState.filter((m) => m.member_id !== memberId);
      }
      resolve({ success: true });
    }, 250);
  });
}


export async function createProject(
  name: string,
  description: string,
  _category?: string,
  ownerName: string = "Project Owner"
): Promise<{ success: boolean; project?: Project; error?: string }> {
  try {
    if (!name.trim()) {
      return { success: false, error: "Project name is required." };
    }

    const user = await getCurrentUser();
    const ownerId = Number(user?.id);

    if (!user || !Number.isInteger(ownerId) || ownerId <= 0) {
      return {
        success: false,
        error: "Please log in again. User ID is invalid.",
      };
    }

    const response = await fetch("http://localhost:8000/api/projects/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: name.trim(),
        description: description.trim(),
        owner_id: ownerId,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.detail || "Project creation failed.",
      };
    }

    const data = await response.json();

    const newProject: Project = {
      project_id: String(data.id),
      project_name: data.name,
      description: data.description || "",
      status: "Active",
      created_date: new Date().toISOString().split("T")[0],
      lead: ownerName,
      total_tasks: 0,
      completed_tasks: 0,
      blocked_tasks: 0,
    };

    return { success: true, project: newProject };
  } catch (error) {
    console.error("Project creation error:", error);
    return {
      success: false,
      error: "Cannot connect to backend. Check that the backend is running.",
    };
  }
}
