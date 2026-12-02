import React from "react";
import { motion } from "framer-motion";
import {
  Video,
  CheckSquare,
  CheckCircle,
  AlertOctagon,
  Sparkles,
  ArrowUpRight,
  Activity,
  Clock,
  User,
  ChevronRight,
  TrendingUp,
  Brain,
  PlusCircle,
  Database,
} from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/Badge";
import { Meeting, Task, Project } from "../../lib/types";

interface DashboardViewProps {
  meetings: Meeting[];
  tasks: Task[];
  projects: Project[];
  isDemoMode?: boolean;
  onNavigate: (tab: string) => void;
  onOpenMeeting: (meeting: Meeting) => void;
  onOpenTask: (task: Task) => void;
  onOpenUploadModal: () => void;
  onToggleDemoMode?: (enabled: boolean) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  meetings,
  tasks,
  projects,
  isDemoMode = false,
  onNavigate,
  onOpenMeeting,
  onOpenTask,
  onOpenUploadModal,
  onToggleDemoMode,
}) => {
  const totalMeetings = meetings.length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "Completed").length;
  const blockedOrDelayedTasks = tasks.filter(
    (t) => t.status === "Blocked" || t.status === "Delayed"
  ).length;

  // Chart data calculation
  const statusCounts: Record<string, number> = {
    Assigned: 0,
    "In Progress": 0,
    Delayed: 0,
    Blocked: 0,
    Completed: 0,
    Reopened: 0,
  };

  tasks.forEach((t) => {
    if (statusCounts[t.status] !== undefined) {
      statusCounts[t.status]++;
    }
  });

  const chartData = [
    { name: "Assigned", value: statusCounts["Assigned"], color: "#06b6d4" },
    { name: "In Progress", value: statusCounts["In Progress"], color: "#6366f1" },
    { name: "Delayed", value: statusCounts["Delayed"], color: "#f59e0b" },
    { name: "Blocked", value: statusCounts["Blocked"], color: "#f43f5e" },
    { name: "Completed", value: statusCounts["Completed"], color: "#10b981" },
    { name: "Reopened", value: statusCounts["Reopened"], color: "#a855f7" },
  ].filter((d) => d.value > 0);

  // Active Project summary calculation
  const mainProject = projects[0] || {
    project_name: "My Active AI Project",
    total_tasks: totalTasks,
    completed_tasks: completedTasks,
    blocked_tasks: blockedOrDelayedTasks,
  };

  const projectTotal = mainProject.total_tasks || totalTasks;
  const projectCompleted = mainProject.completed_tasks || completedTasks;
  const progressPercent = projectTotal > 0 ? Math.round((projectCompleted / projectTotal) * 100) : 0;

  const workflowSteps = [
    { id: "01", label: "Meeting Audio", desc: "Upload recording or transcript" },
    { id: "02", label: "Multi-Agent AI", desc: "Extract tasks & owners" },
    { id: "03", label: "Temporal Tracking", desc: "Map task state evolution" },
    { id: "04", label: "Graph Memory", desc: "Update project state graph" },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Visually Striking Welcome Hero Banner */}
      <div className="relative rounded-3xl p-6 md:p-8 overflow-hidden bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/80 border border-slate-800/90 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-16 w-80 h-80 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 text-xs font-mono shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                <Brain className="w-3.5 h-3.5 text-cyan-400" />
                <span>Multi-Agent AI & Long-Term Memory</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-100 tracking-tight">
                Welcome to <span className="gradient-text">AI Meeting Action Tracker</span>
              </h1>
              <p className="text-xs md:text-sm text-slate-300 leading-relaxed max-w-xl">
                Upload meeting recordings or transcripts to dynamically extract task assignments, track state changes across meetings, and build long-term graph memory.
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={onOpenUploadModal}
                className="px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-semibold text-xs shadow-[0_0_25px_rgba(6,182,212,0.35)] transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Upload Meeting
              </button>
              {onToggleDemoMode && (
                <button
                  onClick={() => onToggleDemoMode(!isDemoMode)}
                  className="px-4 py-3 rounded-2xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 font-medium text-xs transition-all flex items-center gap-2"
                >
                  <Database className="w-4 h-4 text-amber-400" />
                  {isDemoMode ? "Clear Demo Data" : "Load Demo Data"}
                </button>
              )}
            </div>
          </div>

          {/* Workflow Pipeline Viz */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            {workflowSteps.map((step) => (
              <div
                key={step.id}
                className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/90 backdrop-blur-md flex items-center gap-3 hover:border-cyan-500/30 transition-colors group"
              >
                <span className="w-7 h-7 rounded-xl bg-cyan-950 text-cyan-300 border border-cyan-800 flex items-center justify-center text-xs font-bold font-mono shrink-0 group-hover:scale-105 transition-transform">
                  {step.id}
                </span>
                <div className="flex flex-col text-left min-w-0">
                  <span className="text-xs font-semibold text-slate-200 truncate group-hover:text-cyan-300 transition-colors">
                    {step.label}
                  </span>
                  <span className="text-[10px] text-slate-400 truncate">{step.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Meetings */}
        <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
          <Card className="relative overflow-hidden border-t-2 border-t-blue-500">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Total Meetings</span>
              <div className="p-2 rounded-xl bg-blue-950/70 border border-blue-500/30 text-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.2)]">
                <Video className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-100">{totalMeetings}</span>
              <span className="text-[11px] font-mono text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800">
                {totalMeetings > 0 ? "100% Processed" : "0 Uploaded"}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">Indexed in temporal memory</p>
          </Card>
        </motion.div>

        {/* Total Tasks */}
        <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
          <Card className="relative overflow-hidden border-t-2 border-t-cyan-500">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Identified Tasks</span>
              <div className="p-2 rounded-xl bg-cyan-950/70 border border-cyan-500/30 text-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.2)]">
                <CheckSquare className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-100">{totalTasks}</span>
              <span className="text-[11px] font-mono text-emerald-400 px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> AI Extracted
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">Mapped across meetings</p>
          </Card>
        </motion.div>

        {/* Completed Tasks */}
        <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
          <Card className="relative overflow-hidden border-t-2 border-t-emerald-500">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Completed Tasks</span>
              <div className="p-2 rounded-xl bg-emerald-950/70 border border-emerald-500/30 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
                <CheckCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-100">{completedTasks}</span>
              <span className="text-[11px] font-mono text-emerald-400 font-bold">
                {totalTasks > 0 ? `${Math.round((completedTasks / totalTasks) * 100)}% Complete` : "0% Complete"}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">Verified task completions</p>
          </Card>
        </motion.div>

        {/* Overdue / Blocked Tasks */}
        <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
          <Card className="relative overflow-hidden border-t-2 border-t-rose-500">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Overdue / Blocked</span>
              <div className="p-2 rounded-xl bg-rose-950/70 border border-rose-500/30 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.2)]">
                <AlertOctagon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-100">{blockedOrDelayedTasks}</span>
              <span className="text-[11px] font-mono text-rose-400 px-2 py-0.5 rounded bg-rose-950/60 border border-rose-800">
                Action Req.
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">Tasks requiring review</p>
          </Card>
        </motion.div>
      </div>

      {/* 3. Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Task Status Overview Donut Chart */}
        <Card className="lg:col-span-1 space-y-4 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              Task Status Overview
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">
              {isDemoMode ? "Demo Dataset" : "Live Dataset"}
            </span>
          </div>

          {totalTasks > 0 ? (
            <>
              <div className="h-56 w-full relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="#070a13" strokeWidth={3} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "12px",
                        color: "#f8fafc",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-slate-100">{totalTasks}</span>
                  <span className="text-[10px] text-slate-400 font-mono uppercase">Tasks</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
                {chartData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="text-slate-300 truncate">{item.name}</span>
                    </div>
                    <span className="font-semibold text-slate-100 font-mono ml-1">{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-slate-500">
                <CheckSquare className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-300">No Tasks Identified Yet</p>
                <p className="text-[11px] text-slate-500 max-w-xs mx-auto mt-1">
                  Upload a meeting recording or transcript to extract task assignments.
                </p>
              </div>
            </div>
          )}
        </Card>

        {/* Project Progress & Task Activity Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Project Progress Overview */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] text-cyan-400 font-mono uppercase tracking-wider">Primary Target Project</span>
                <h3 className="text-base font-bold text-slate-100">{mainProject.project_name}</h3>
              </div>
              <button
                onClick={() => onNavigate("projects")}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium"
              >
                Project overview <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Calculated Completion ({projectCompleted} of {projectTotal} tasks)</span>
                <span className="font-mono font-bold text-cyan-400">{progressPercent}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-950 border border-slate-800 overflow-hidden p-0.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 text-center text-xs">
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Total Tasks</span>
                <span className="font-bold text-slate-200 text-sm font-mono">{projectTotal}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Completed</span>
                <span className="font-bold text-emerald-400 text-sm font-mono">{projectCompleted}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Blocked Tasks</span>
                <span className="font-bold text-rose-400 text-sm font-mono">{mainProject.blocked_tasks || 0}</span>
              </div>
            </div>
          </Card>

          {/* Recent Task Activity Feed */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-400" />
                Recent Task State Transitions
              </h3>
              <button
                onClick={() => onNavigate("timeline")}
                className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1"
              >
                Full timeline <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {totalTasks > 0 ? (
              <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                {tasks.slice(0, 3).map((t, idx) => (
                  <div key={t.task_id} className="relative">
                    <span className="absolute -left-6 top-1.5 w-2.5 h-2.5 rounded-full bg-cyan-400 ring-4 ring-slate-900" />
                    <div className="flex items-start justify-between text-xs">
                      <div>
                        <span className="font-semibold text-slate-200">{t.task_id}: {t.task_name}</span>
                        <p className="text-slate-400 text-[11px] mt-0.5">
                          Owner: <span className="text-slate-200 font-medium">{t.owner}</span> | Status: <span className="text-cyan-400 font-medium">{t.status}</span>
                        </p>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">{t.meeting_date || "Recent"}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                No task state transitions recorded yet. Upload a meeting to track task history.
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* 4. Recent Meetings & My Tasks Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Meetings Card List */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Video className="w-4 h-4 text-cyan-400" />
              Recent Indexed Meetings
            </h3>
            {meetings.length > 0 && (
              <button
                onClick={() => onNavigate("meetings")}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium"
              >
                View all ({meetings.length}) <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {meetings.length > 0 ? (
            <div className="space-y-2.5">
              {meetings.slice(0, 3).map((mtg) => (
                <div
                  key={mtg.meeting_id}
                  onClick={() => onOpenMeeting(mtg)}
                  className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 hover:border-cyan-500/40 hover:bg-slate-900/60 cursor-pointer transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-cyan-400">{mtg.meeting_id}</span>
                      <span className="text-xs font-semibold text-slate-200 group-hover:text-cyan-300 transition-colors truncate">
                        {mtg.meeting_title}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                      <span>{mtg.meeting_date}</span>
                      <span>•</span>
                      <span>{mtg.duration_minutes} mins</span>
                      <span>•</span>
                      <span className="text-cyan-400 font-semibold">{mtg.extracted_tasks_count} tasks</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 text-[10px] border border-emerald-800 font-medium">
                      Processed
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-slate-200 transition-colors" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-slate-950/40 border border-slate-800 text-center space-y-3">
              <p className="text-xs text-slate-400 font-medium">No meetings have been uploaded yet.</p>
              <button
                onClick={onOpenUploadModal}
                className="px-4 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-semibold inline-flex items-center gap-2"
              >
                <PlusCircle className="w-4 h-4" />
                Upload Your First Meeting
              </button>
            </div>
          )}
        </Card>

        {/* Active Team Tasks List */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-emerald-400" />
              Active Team Tasks
            </h3>
            {tasks.length > 0 && (
              <button
                onClick={() => onNavigate("tasks")}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium"
              >
                View all tasks <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {tasks.length > 0 ? (
            <div className="space-y-2.5">
              {tasks.slice(0, 4).map((task) => (
                <div
                  key={task.task_id}
                  onClick={() => onOpenTask(task)}
                  className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 hover:border-cyan-500/40 hover:bg-slate-900/60 cursor-pointer transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-cyan-400">{task.task_id}</span>
                      <span className="text-xs font-medium text-slate-200 group-hover:text-cyan-300 transition-colors truncate">
                        {task.task_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-500" />
                        {task.owner}
                      </span>
                      <span className="font-mono">Due: {task.deadline}</span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <StatusBadge status={task.status} size="sm" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-slate-950/40 border border-slate-800 text-center space-y-3">
              <p className="text-xs text-slate-400 font-medium">No tasks have been identified yet.</p>
              <p className="text-[11px] text-slate-500">
                Tasks will be automatically extracted after you process a meeting.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
