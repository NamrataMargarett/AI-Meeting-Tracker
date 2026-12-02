import React, { useState, useEffect } from "react";
import { Users, UserPlus, Shield, Mail, CheckCircle2, Clock, Trash2, Edit2, AlertCircle, Sparkles, UserCheck } from "lucide-react";
import { Card } from "../ui/Card";
import { ProjectMember, ProjectInvitation, ProjectRole } from "../../lib/types";
import {
  getProjectMembers,
  getProjectInvitations,
  inviteProjectMember,
  updateMemberRole,
  removeProjectMember,
} from "../../lib/services/teamService";

interface TeamManagementViewProps {
  projectId?: string;
  projectName?: string;
  currentUserRole?: ProjectRole;
}

export const TeamManagementView: React.FC<TeamManagementViewProps> = ({
  projectId = "PRJ-101",
  projectName = "Nexus AI Core Gateway",
  currentUserRole = "Project Owner",
}) => {
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [invitations, setInvitations] = useState<ProjectInvitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Invite Modal State
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [selectedRole, setSelectedRole] = useState<ProjectRole>("Member");
  const [inviteFeedback, setInviteFeedback] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    loadTeamData();
  }, [projectId]);

  const loadTeamData = async () => {
    setIsLoading(true);
    const m = await getProjectMembers(projectId);
    const i = await getProjectInvitations(projectId);
    setMembers(m);
    setInvitations(i);
    setIsLoading(false);
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteFeedback(null);

    const res = await inviteProjectMember(projectId, inviteEmail, selectedRole);
    if (res.success && res.invitation) {
      setInviteFeedback({
        success: true,
        message: `Invitation sent to ${res.invitation.email} as ${res.invitation.role}.`,
      });
      setInviteEmail("");
      loadTeamData();
    } else {
      setInviteFeedback({
        success: false,
        message: res.error || "Failed to send invitation.",
      });
    }
  };

  const handleRoleChange = async (memberId: string, newRole: ProjectRole) => {
    await updateMemberRole(memberId, newRole);
    loadTeamData();
  };

  const handleRemoveMember = async (memberId: string) => {
    if (window.confirm("Are you sure you want to remove this member from the project?")) {
      await removeProjectMember(memberId);
      loadTeamData();
    }
  };

  const roleColors: Record<ProjectRole, string> = {
    "Project Owner": "bg-purple-950 text-purple-300 border-purple-800",
    Admin: "bg-blue-950 text-blue-300 border-blue-800",
    "Project Manager": "bg-cyan-950 text-cyan-300 border-cyan-800",
    Member: "bg-emerald-950 text-emerald-300 border-emerald-800",
    Viewer: "bg-slate-900 text-slate-400 border-slate-800",
  };

  const roleDescriptions: Record<ProjectRole, string> = {
    "Project Owner": "Creates and owns the project. Full access to settings, membership, and role assignments.",
    Admin: "Helps manage project membership, settings, and team access permissions.",
    "Project Manager": "Views project progress and manages tasks, deadlines, and deliverables.",
    Member: "Views project information and works with assigned project tasks.",
    Viewer: "Read-only access to project overview, meetings, tasks, and knowledge graph.",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 text-[10px] font-mono border border-cyan-800">
            <Users className="w-3 h-3 text-cyan-400" />
            Project Membership & Access Governance
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-100 mt-1 flex items-center gap-2">
            Team Management
            <span className="text-xs text-slate-400 font-mono font-normal">({projectName})</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage project team members, assign application access roles, and send email invitations.
          </p>
        </div>

        <button
          onClick={() => {
            setIsInviteModalOpen(true);
            setInviteFeedback(null);
          }}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-xs shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all flex items-center gap-2 shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          Invite Team Member
        </button>
      </div>

      {/* Role Notice Banner */}
      <Card className="p-4 bg-slate-950/80 border border-slate-800 text-xs text-slate-300 space-y-2">
        <div className="flex items-center gap-2 text-cyan-400 font-semibold">
          <Shield className="w-4 h-4" />
          <span>Application Access Roles vs. Meeting Task Responsibilities</span>
        </div>
        <p className="leading-relaxed text-slate-400 text-[11px]">
          Application access roles (Owner, Admin, Manager, Member, Viewer) control project governance permissions.
          In contrast, task owners and action items are extracted dynamically by the AI from meeting transcripts based on what speakers actually say during meetings.
        </p>
      </Card>

      {/* Active Team Members List */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-400" />
            Active Project Members ({members.length})
          </h3>
          <span className="text-[10px] text-slate-400 font-mono">Your Role: {currentUserRole}</span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-400 animate-pulse">
            Loading project team members...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[10px]">
                <tr>
                  <th className="pb-3 font-semibold">Member</th>
                  <th className="pb-3 font-semibold">Email</th>
                  <th className="pb-3 font-semibold">Assigned Project Role</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {members.map((mbr) => (
                  <tr key={mbr.member_id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3 pr-3 font-semibold text-slate-200">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-mono text-[10px] text-cyan-300">
                          {mbr.full_name.split(" ").map((n) => n[0]).join("")}
                        </div>
                        <span>{mbr.full_name}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-mono text-slate-400">{mbr.email}</td>
                    <td className="py-3 pr-3">
                      <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-medium ${roleColors[mbr.role]}`}>
                        {mbr.role}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono">
                      <span className="inline-flex items-center gap-1.5 text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" />
                        Active
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Change Role Selector */}
                        <select
                          value={mbr.role}
                          onChange={(e) => handleRoleChange(mbr.member_id, e.target.value as ProjectRole)}
                          disabled={mbr.role === "Project Owner"}
                          className="bg-slate-950 border border-slate-800 text-slate-300 rounded-lg px-2 py-1 text-[11px] focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                        >
                          <option value="Project Owner">Project Owner</option>
                          <option value="Admin">Admin</option>
                          <option value="Project Manager">Project Manager</option>
                          <option value="Member">Member</option>
                          <option value="Viewer">Viewer</option>
                        </select>

                        {mbr.role !== "Project Owner" && (
                          <button
                            onClick={() => handleRemoveMember(mbr.member_id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
                            title="Remove member"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Pending Invitations Section */}
      {invitations.length > 0 && (
        <Card className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            Pending Project Invitations ({invitations.length})
          </h3>
          <div className="space-y-2">
            {invitations.map((inv) => (
              <div
                key={inv.invitation_id}
                className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-mono text-slate-200">{inv.email}</span>
                  <p className="text-[11px] text-slate-400">
                    Invited as <span className="text-cyan-400 font-semibold">{inv.role}</span> by {inv.invited_by} on {inv.sent_date}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 text-[10px] font-mono">
                  Pending Acceptance
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Role Definitions Guide */}
      <Card className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <Shield className="w-4 h-4 text-purple-400" />
          Project Role Permissions Reference Guide
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {(Object.keys(roleDescriptions) as ProjectRole[]).map((r) => (
            <div key={r} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-medium ${roleColors[r]}`}>
                {r}
              </span>
              <p className="text-[11px] text-slate-400 leading-normal pt-1">{roleDescriptions[r]}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Invite Modal Overlay */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md glass-panel p-6 rounded-2xl border border-slate-800 bg-slate-900 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-cyan-400" />
                Invite Team Member to Project
              </h3>
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            {inviteFeedback && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  inviteFeedback.success
                    ? "bg-emerald-950/80 border border-emerald-800 text-emerald-300"
                    : "bg-rose-950/80 border border-rose-800 text-rose-300"
                }`}
              >
                {inviteFeedback.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{inviteFeedback.message}</span>
              </div>
            )}

            <form onSubmit={handleSendInvite} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium block">Member Email Address *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@example.edu"
                    className="w-full h-10 pl-9 pr-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium block">Assign Project Access Role *</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as ProjectRole)}
                  className="w-full h-10 px-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 text-xs"
                >
                  <option value="Admin">Admin</option>
                  <option value="Project Manager">Project Manager</option>
                  <option value="Member">Member</option>
                  <option value="Viewer">Viewer</option>
                </select>
                <p className="text-[10px] text-slate-500">{roleDescriptions[selectedRole]}</p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold hover:from-cyan-400 hover:to-blue-500 shadow-md"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
