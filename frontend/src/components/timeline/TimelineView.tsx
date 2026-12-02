import React, { useState } from "react";
import { motion } from "framer-motion";
import { GitCommit, Filter, Calendar, User, ChevronRight, Video, Sparkles, CheckCircle2 } from "lucide-react";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/Badge";
import { Task, Project, Meeting } from "../../lib/types";

interface TimelineViewProps {
  tasks: Task[];
  projects: Project[];
  meetings: Meeting[];
  onOpenTask: (task: Task) => void;
  onOpenMeeting: (meeting: Meeting) => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  tasks,
  projects,
  meetings,
  onOpenTask,
  onOpenMeeting,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>("PRJ-101");
  const [ownerFilter, setOwnerFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  // Filter tasks by project, owner, status
  const filteredTasks = tasks.filter((task) => {
    const matchesProject = task.project_id === selectedProjectId;
    const matchesOwner = ownerFilter === "All" || task.owner === ownerFilter;
    const matchesStatus = statusFilter === "All" || task.status === statusFilter;
    return matchesProject && matchesOwner && matchesStatus;
  });

  // Filter meetings for this project sorted by date
  const projectMeetings = meetings
    .filter((m) => m.project_id === selectedProjectId)
    .sort((a, b) => new Date(a.meeting_date).getTime() - new Date(b.meeting_date).getTime());

  const uniqueOwners = Array.from(new Set(tasks.map((t) => t.owner)));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-purple-950 text-purple-300 text-[10px] font-mono border border-purple-800 mb-1">
            <Sparkles className="w-3 h-3 text-purple-400" />
            Temporal Task Reconstruction
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-2">
            <GitCommit className="w-6 h-6 text-purple-400" />
            Multi-Meeting Task Timeline
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Visualize how task states evolve across sequential project meetings over time.
          </p>
        </div>

        {/* Project Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Select Project:</span>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="h-10 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-cyan-400 focus:outline-none focus:border-cyan-500/60"
          >
            {projects.map((prj) => (
              <option key={prj.project_id} value={prj.project_id}>
                {prj.project_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400">Owner:</span>
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none"
            >
              <option value="All">All Owners</option>
              {uniqueOwners.map((owner) => (
                <option key={owner} value={owner}>
                  {owner}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Blocked">Blocked</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="text-xs font-mono text-cyan-400">
          Showing {filteredTasks.length} tasks across {projectMeetings.length} meetings
        </div>
      </Card>

      {/* Sequential Meeting Dates Header Bar */}
      <Card className="overflow-x-auto space-y-4">
        <div className="text-xs font-semibold text-slate-200 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-cyan-400" />
            Sequential Meeting History Timeline
          </span>
          <span className="text-[10px] text-slate-500 font-mono">Chronological Left → Right</span>
        </div>

        {/* Meeting Nodes Header Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
          {projectMeetings.map((mtg, idx) => (
            <div
              key={mtg.meeting_id}
              onClick={() => onOpenMeeting(mtg)}
              className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-cyan-500/40 cursor-pointer transition-all space-y-1 group"
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-cyan-400 font-bold">{mtg.meeting_id}</span>
                <span className="text-slate-500">{mtg.meeting_date}</span>
              </div>
              <h4 className="text-xs font-semibold text-slate-200 group-hover:text-cyan-300 truncate">
                {mtg.meeting_title}
              </h4>
            </div>
          ))}
        </div>
      </Card>

      {/* Swimlane Task Evolution Cards */}
      {filteredTasks.length > 0 ? (
        <div className="space-y-4">
          {filteredTasks.map((task) => (
            <Card
              key={task.task_id}
              className="space-y-3 p-4 hover:border-slate-700 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-cyan-400">{task.task_id}</span>
                  <h3 className="text-sm font-semibold text-slate-100">{task.task_name}</h3>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    {task.owner}
                  </span>
                  <StatusBadge status={task.status} size="sm" />
                  <button
                    onClick={() => onOpenTask(task)}
                    className="text-xs text-cyan-400 hover:underline flex items-center gap-1 font-medium"
                  >
                    View history <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Task State Progression Across Meetings */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs pt-1">
                {projectMeetings.map((mtg, idx) => {
                  // Determine status of this task at this meeting point
                  const isOriginMeeting = task.meeting_id === mtg.meeting_id;
                  const isCurrentMeeting = task.meeting_id === mtg.meeting_id;

                  return (
                    <div
                      key={mtg.meeting_id}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        isCurrentMeeting
                          ? "bg-slate-900 border-cyan-500/50 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                          : "bg-slate-950/40 border-slate-800/60"
                      }`}
                    >
                      <span className="text-[10px] font-mono text-slate-500 block mb-1">
                        {mtg.meeting_id}
                      </span>

                      {isCurrentMeeting ? (
                        <div className="space-y-1">
                          <StatusBadge status={task.status} size="sm" />
                          <span className="text-[10px] text-slate-400 block truncate">
                            Updated state
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-600 font-mono italic">
                          No direct change
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        /* Empty State */
        <Card className="p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-3xl bg-purple-950/60 border border-purple-500/30 flex items-center justify-center text-purple-400 mx-auto shadow-[0_0_20px_rgba(168,85,247,0.15)]">
            <GitCommit className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">
              {tasks.length === 0 ? "No temporal task state history yet" : "No tasks match timeline filters"}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
              {tasks.length === 0
                ? "The temporal timeline tracks task state transitions (Assigned -> In Progress -> Blocked -> Completed) across sequential meetings as your project evolves."
                : "Try switching projects or clearing owner/status filter selections."}
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};
