import React, { useState } from "react";
import { motion } from "framer-motion";
import { Search, Filter, LayoutGrid, List, CheckSquare, User, Calendar, ChevronRight, XCircle } from "lucide-react";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/Badge";
import { Task, TaskStatus } from "../../lib/types";

interface TasksViewProps {
  tasks: Task[];
  onOpenTask: (task: Task) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({ tasks, onOpenTask }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [ownerFilter, setOwnerFilter] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Filter tasks
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.task_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.task_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.owner.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "All" || task.status === statusFilter;
    const matchesOwner = ownerFilter === "All" || task.owner === ownerFilter;

    return matchesSearch && matchesStatus && matchesOwner;
  });

  // Extract unique owners for filter dropdown
  const uniqueOwners = Array.from(new Set(tasks.map((t) => t.owner)));

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("All");
    setOwnerFilter("All");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-cyan-400" />
            Task Intelligence Board
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Track tasks identified from meeting transcripts and monitor temporal state transitions across discussions.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-slate-400 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
          <span className="px-2 py-1 rounded bg-cyan-950 text-cyan-300 font-bold">
            {filteredTasks.length} Tasks
          </span>
        </div>
      </div>

      {/* Filter & View Mode Controls Bar */}
      <Card className="space-y-4 p-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Search Bar */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search task name, ID, or owner..."
              className="w-full h-10 pl-10 pr-4 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Status Dropdown */}
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Filter className="w-3.5 h-3.5" />
              <span>Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/60"
              >
                <option value="All">All Statuses</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Delayed">Delayed</option>
                <option value="Blocked">Blocked</option>
                <option value="Completed">Completed</option>
                <option value="Reopened">Reopened</option>
              </select>
            </div>

            {/* Owner Dropdown */}
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Owner:</span>
              <select
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
                className="h-9 px-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/60"
              >
                <option value="All">All Owners</option>
                {uniqueOwners.map((owner) => (
                  <option key={owner} value={owner}>
                    {owner}
                  </option>
                ))}
              </select>
            </div>

            {/* Clear Filters Button */}
            {(searchQuery || statusFilter !== "All" || ownerFilter !== "All") && (
              <button
                onClick={handleClearFilters}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs transition-colors flex items-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" />
                Clear
              </button>
            )}

            {/* Grid vs Table View Mode Switcher */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 ml-auto md:ml-0">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === "grid"
                    ? "bg-cyan-950 text-cyan-400 border border-cyan-800"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === "table"
                    ? "bg-cyan-950 text-cyan-400 border border-cyan-800"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Task List / Grid Rendering */}
      {filteredTasks.length > 0 ? (
        viewMode === "grid" ? (
          /* Grid View Layout */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTasks.map((task, idx) => (
              <motion.div
                key={task.task_id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
              >
                <Card
                  onClick={() => onOpenTask(task)}
                  glowColor={task.status === "Blocked" ? "none" : "cyan"}
                  className="h-full flex flex-col justify-between space-y-4 group cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-semibold text-cyan-400">
                        {task.task_id}
                      </span>
                      <StatusBadge status={task.status} size="sm" />
                    </div>

                    <h3 className="text-sm font-bold text-slate-100 group-hover:text-cyan-300 transition-colors line-clamp-2">
                      {task.task_name}
                    </h3>

                    {task.description && (
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {task.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-500" />
                        {task.owner}
                      </span>
                      <span className="flex items-center gap-1.5 font-mono">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        Due: {task.deadline}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-cyan-400 font-medium pt-1">
                      <span className="text-[10px] text-slate-500 font-mono">
                        {task.project_name || "Nexus AI"}
                      </span>
                      <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-1 text-[11px]">
                        Task state history <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          /* Table View Layout */
          <Card className="overflow-x-auto p-0 border border-slate-800">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                <tr>
                  <th className="p-3">Task ID</th>
                  <th className="p-3">Task Name</th>
                  <th className="p-3">Owner</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Deadline</th>
                  <th className="p-3">Meeting Reference</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredTasks.map((task) => (
                  <tr
                    key={task.task_id}
                    onClick={() => onOpenTask(task)}
                    className="hover:bg-slate-900/60 cursor-pointer transition-colors group"
                  >
                    <td className="p-3 font-mono font-semibold text-cyan-400">{task.task_id}</td>
                    <td className="p-3 font-medium text-slate-100 group-hover:text-cyan-300 max-w-xs truncate">
                      {task.task_name}
                    </td>
                    <td className="p-3 text-slate-300">{task.owner}</td>
                    <td className="p-3">
                      <StatusBadge status={task.status} size="sm" />
                    </td>
                    <td className="p-3 font-mono text-slate-400">{task.deadline}</td>
                    <td className="p-3 font-mono text-slate-400">{task.meeting_id}</td>
                    <td className="p-3 text-right">
                      <button className="text-xs text-cyan-400 group-hover:underline flex items-center gap-1 ml-auto">
                        History <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )
      ) : (
        /* Empty State */
        <Card className="p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-3xl bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto shadow-[0_0_20px_rgba(6,182,212,0.15)]">
            <CheckSquare className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">
              {tasks.length === 0 ? "No tasks identified yet" : "No tasks match selected filters"}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
              {tasks.length === 0
                ? "Tasks are automatically extracted from uploaded meeting audio, video, or transcript files using Multi-Agent AI."
                : "Try adjusting your status or owner dropdown selections."}
            </p>
          </div>
          {tasks.length > 0 && (
            <button
              onClick={handleClearFilters}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium hover:bg-slate-700 transition-colors"
            >
              Clear All Filters
            </button>
          )}
        </Card>
      )}
    </div>
  );
};
