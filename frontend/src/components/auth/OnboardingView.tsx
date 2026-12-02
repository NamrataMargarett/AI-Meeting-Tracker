import React, { useState } from "react";
import { FolderPlus, Users, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { createProject } from "../../lib/services/teamService";
import { User, Project } from "../../lib/types";

interface OnboardingViewProps {
  user: User;
  onCompleteOnboarding: (project: Project) => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({ user, onCompleteOnboarding }) => {
  const [activeTab, setActiveTab] = useState<"create" | "join">("create");
  const [projectName, setProjectName] = useState("Nexus AI Core Gateway");
  const [description, setDescription] = useState(
    "Multi-agent LLM routing engine with real-time vector memory integration and temporal state graph."
  );
  const [category, setCategory] = useState("AI / Machine Learning");
  const [joinCode, setJoinCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) return;

    setIsLoading(true);
    const res = await createProject(projectName, description, category, user.full_name);
    setIsLoading(false);

    if (res.success && res.project) {
      onCompleteOnboarding(res.project);
    }
  };

  const handleJoinProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      const mockJoinedProject: Project = {
        project_id: "PRJ-101",
        project_name: "Nexus AI Core Gateway",
        description: "Multi-agent LLM routing engine with real-time vector memory integration.",
        status: "Active",
        created_date: "2026-08-01",
        lead: user.full_name,
        total_tasks: 12,
        completed_tasks: 7,
        blocked_tasks: 2,
      };
      onCompleteOnboarding(mockJoinedProject);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-[#070a13] flex items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      <div className="w-full max-w-lg relative z-10 glass-panel p-6 md:p-8 rounded-3xl border border-slate-800 bg-slate-900/90 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 text-xs font-mono">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Welcome, {user.full_name}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-100 tracking-tight">
            Set Up Your Project Workspace
          </h1>
          <p className="text-xs text-slate-400">
            Create a new project workspace as Project Owner or join an existing team.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className={`py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 ${
              activeTab === "create"
                ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <FolderPlus className="w-4 h-4" />
            <span>Create New Project</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("join")}
            className={`py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 ${
              activeTab === "join"
                ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold shadow-[0_0_15px_rgba(6,182,212,0.3)]"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Join Existing Team</span>
          </button>
        </div>

        {/* Tab 1: Create Project Form */}
        {activeTab === "create" && (
          <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-slate-300 font-medium block">Project Name *</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Nexus AI Core Gateway"
                className="w-full h-11 px-4 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/40 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-300 font-medium block">Project Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Describe project objectives and scope..."
                className="w-full p-3 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/40 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-300 font-medium block">Project Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-11 px-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 text-xs"
              >
                <option value="AI / Machine Learning">AI / Machine Learning</option>
                <option value="Software Engineering">Software Engineering</option>
                <option value="Research & Development">Research & Development</option>
                <option value="Enterprise Systems">Enterprise Systems</option>
              </select>
            </div>

            <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-[11px] text-cyan-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>You will be assigned as <strong>Project Owner</strong> with full team invite permissions.</span>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 text-white font-semibold text-xs shadow-[0_0_20px_rgba(6,182,212,0.35)] transition-all flex items-center justify-center gap-2"
            >
              {isLoading ? <span>Initializing Project...</span> : <span>Create Project & Launch Workspace</span>}
            </button>
          </form>
        )}

        {/* Tab 2: Join Project Form */}
        {activeTab === "join" && (
          <form onSubmit={handleJoinProject} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-slate-300 font-medium block">Invitation Code or Link</label>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="INV-101-NEXUS-AI"
                className="w-full h-11 px-4 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500/60 text-xs font-mono"
                required
              />
            </div>

            <p className="text-[11px] text-slate-400">
              Enter the invitation code sent to your email by the Project Owner.
            </p>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 text-white font-semibold text-xs shadow-[0_0_20px_rgba(6,182,212,0.35)] transition-all flex items-center justify-center gap-2"
            >
              {isLoading ? <span>Verifying Code...</span> : <span>Accept Invitation & Join Team</span>}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
