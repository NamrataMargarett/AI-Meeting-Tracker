import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, User, Calendar, GitCommit, CheckSquare, Sparkles, Clock, AlertTriangle, Layers, Video } from "lucide-react";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/Badge";
import { Task, TaskHistoryItem } from "../../lib/types";
import { getTaskHistory } from "../../lib/services/api";

interface TaskDetailsViewProps {
  task: Task | null;
  onBack: () => void;
  onOpenMeeting?: (meetingId: string) => void;
}

export const TaskDetailsView: React.FC<TaskDetailsViewProps> = ({
  task,
  onBack,
  onOpenMeeting,
}) => {
  const [historyItems, setHistoryItems] = useState<TaskHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  useEffect(() => {
    if (task) {
      setIsLoadingHistory(true);
      getTaskHistory(task.task_id).then((history) => {
        setHistoryItems(history);
        setIsLoadingHistory(false);
      });
    }
  }, [task]);

  if (!task) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-slate-400 text-xs">No task selected.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-medium"
        >
          Back to Tasks
        </button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Back Button */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800">
              {task.task_id}
            </span>
            <span className="text-xs text-slate-400 font-medium">
              {task.project_name || "Nexus AI Core Gateway"}
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-100 mt-1">
            {task.task_name}
          </h1>
        </div>
      </div>

      {/* Task Overview Info Card */}
      <Card className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Task Description
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            {task.description || "Detailed action task identified during meeting discussions."}
          </p>

          {/* Dependencies */}
          {task.dependencies && task.dependencies.length > 0 && (
            <div className="pt-2 space-y-2">
              <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                Technical Dependencies
              </span>
              <div className="flex flex-wrap gap-2">
                {task.dependencies.map((dep, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-slate-300"
                  >
                    {dep}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Task Attributes Panel */}
        <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Current Status:</span>
            <StatusBadge status={task.status} size="sm" />
          </div>

          <div className="flex items-center justify-between border-t border-slate-800 pt-2">
            <span className="text-slate-400">Assigned Owner:</span>
            <span className="font-semibold text-slate-200 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-slate-500" />
              {task.owner}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800 pt-2">
            <span className="text-slate-400">Target Deadline:</span>
            <span className="font-mono text-slate-200 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              {task.deadline}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800 pt-2">
            <span className="text-slate-400">Source Meeting:</span>
            <button
              onClick={() => onOpenMeeting && onOpenMeeting(task.meeting_id)}
              className="font-mono text-cyan-400 hover:underline flex items-center gap-1"
            >
              <Video className="w-3.5 h-3.5" />
              {task.meeting_id}
            </button>
          </div>
        </div>
      </Card>

      {/* Temporal Task History Timeline (Main Research Focus) */}
      <Card className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 text-[10px] font-mono border border-cyan-800">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              Temporal State Graph Reconstruction
            </div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <GitCommit className="w-5 h-5 text-cyan-400" />
              Task Evolution Across Meetings
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 max-w-sm">
            Tracks how this single task identity evolved state over multiple meetings over time.
          </p>
        </div>

        {/* Vertical Timeline */}
        {isLoadingHistory ? (
          <div className="p-8 text-center text-xs text-slate-400 animate-pulse">
            Reconstructing task temporal state graph from meeting transcripts...
          </div>
        ) : (
          <div className="relative pl-6 md:pl-8 space-y-8 before:absolute before:left-2.5 md:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-cyan-500 before:via-blue-500 before:to-indigo-500">
            {historyItems.map((item, idx) => (
              <motion.div
                key={item.history_id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="relative group"
              >
                {/* Timeline Dot Icon */}
                <div className="absolute -left-6 md:-left-8 top-1 w-5 h-5 rounded-full bg-slate-900 border-2 border-cyan-400 flex items-center justify-center text-[10px] text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.4)]">
                  {idx + 1}
                </div>

                {/* Timeline Card Content */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-cyan-500/40 transition-all space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Video className="w-4 h-4 text-cyan-400" />
                      <span className="font-semibold text-xs text-slate-200">
                        {item.meeting_title}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                        {item.meeting_id}
                      </span>
                    </div>

                    <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {item.meeting_date}
                    </span>
                  </div>

                  {/* State Transition Visual Badge */}
                  <div className="flex items-center gap-3 text-xs pt-1">
                    <span className="text-slate-400">State Transition:</span>
                    {item.previous_status ? (
                      <StatusBadge status={item.previous_status} size="sm" />
                    ) : (
                      <span className="text-[11px] text-slate-500 font-mono italic">Initial Extraction</span>
                    )}
                    <span className="text-cyan-400 font-bold">→</span>
                    <StatusBadge status={item.new_status} size="sm" />
                  </div>

                  {/* Rationale Note */}
                  <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800/80 text-xs text-slate-300 leading-relaxed">
                    <p>{item.update_description || item.update_summary}</p>
                    <div className="mt-1 text-[10px] text-slate-500 font-mono flex items-center gap-1">
                      <span>Mapped by:</span>
                      <span className="text-cyan-400">{item.updated_by || "AI Temporal Engine"}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
