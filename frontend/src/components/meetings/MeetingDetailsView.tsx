import React, { useState } from "react";
import { ArrowLeft, Clock, Calendar, CheckSquare, Search, Sparkles, User, ChevronRight, MessageSquare } from "lucide-react";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/Badge";
import { Meeting, Task } from "../../lib/types";

interface MeetingDetailsViewProps {
  meeting: Meeting | null;
  tasks: Task[];
  onBack: () => void;
  onOpenTask: (task: Task) => void;
  onOpenAnalysisResults?: (meetingId: string) => void;
}

export const MeetingDetailsView: React.FC<MeetingDetailsViewProps> = ({
  meeting,
  tasks,
  onBack,
  onOpenTask,
  onOpenAnalysisResults,
}) => {
  const [transcriptSearch, setTranscriptSearch] = useState("");

  if (!meeting) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-slate-400 text-xs">No meeting selected.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-medium"
        >
          Back to Meetings
        </button>
      </Card>
    );
  }

  // Filter extracted tasks for this meeting
  const meetingTasks = tasks.filter((t) => t.meeting_id === meeting.meeting_id);

  // Parse transcript lines into structured speaker bubbles
  const transcriptLines = meeting.transcript.split("\n").filter((line) => line.trim() !== "");

  const filteredLines = transcriptLines.filter((line) =>
    line.toLowerCase().includes(transcriptSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header & Back Navigation */}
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
              {meeting.meeting_id}
            </span>
            <span className="text-xs text-slate-400 font-medium">
              {meeting.project_name || "Nexus AI Core Gateway"}
            </span>
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-100 mt-1">
            {meeting.meeting_title}
          </h1>
        </div>
      </div>

      {/* Meta Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-slate-400 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            {meeting.meeting_date}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            {meeting.duration_minutes} Minutes
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5 text-emerald-400">
            <CheckSquare className="w-3.5 h-3.5" />
            {meetingTasks.length} Extracted Tasks
          </span>
        </div>

        {onOpenAnalysisResults && (
          <button
            onClick={() => onOpenAnalysisResults(meeting.meeting_id)}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium text-xs font-sans shadow-md flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            View AI Extraction & Review Screen
          </button>
        )}
      </div>

      {/* Executive Summary & Key Decisions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Executive Summary Card */}
        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-cyan-400">
            <Sparkles className="w-4 h-4" />
            <h3 className="text-sm font-semibold text-slate-100">AI Executive Summary</h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {meeting.summary || "Summary extracted automatically by multi-agent meeting processing engine."}
          </p>
        </Card>

        {/* Key Decisions Card */}
        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-purple-400">
            <CheckSquare className="w-4 h-4" />
            <h3 className="text-sm font-semibold text-slate-100">Key Decisions Identified</h3>
          </div>
          <ul className="space-y-2 text-xs text-slate-300">
            {meeting.decisions && meeting.decisions.length > 0 ? (
              meeting.decisions.map((dec, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400 shrink-0 mt-1.5" />
                  <span>{dec}</span>
                </li>
              ))
            ) : (
              <li className="text-slate-500">No major decisions flagged for this session.</li>
            )}
          </ul>
        </Card>
      </div>

      {/* Extracted Tasks Section */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-cyan-400" />
          Extracted Action Tasks ({meetingTasks.length})
        </h3>

        {meetingTasks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {meetingTasks.map((task) => (
              <Card
                key={task.task_id}
                onClick={() => onOpenTask(task)}
                hoverEffect
                className="p-4 space-y-2 group cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-cyan-400">{task.task_id}</span>
                  <StatusBadge status={task.status} size="sm" />
                </div>
                <h4 className="text-xs font-semibold text-slate-200 group-hover:text-cyan-300 transition-colors">
                  {task.task_name}
                </h4>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3 text-slate-500" />
                    {task.owner}
                  </span>
                  <span>Due: {task.deadline}</span>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-4 text-slate-400 text-xs text-center">
            No specific task entities identified in this meeting session.
          </Card>
        )}
      </div>

      {/* Transcript Section with Speaker Cards */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2 text-slate-100">
            <MessageSquare className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-semibold">Indexed Transcript</h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={transcriptSearch}
              onChange={(e) => setTranscriptSearch(e.target.value)}
              placeholder="Search in transcript..."
              className="w-full h-8 pl-8 pr-3 bg-slate-950/80 border border-slate-800 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
            />
          </div>
        </div>

        {/* Transcript Conversation Speech Blocks */}
        <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
          {filteredLines.length > 0 ? (
            filteredLines.map((line, idx) => {
              // Parse timestamp and speaker (e.g. "[00:01] Rahul Sharma: Good morning")
              const match = line.match(/^(\[\d{2}:\d{2}\])?\s*([^:]+):\s*(.*)$/);
              const timestamp = match ? match[1] : "";
              const speaker = match ? match[2] : "Speaker";
              const text = match ? match[3] : line;

              // Color badge by speaker
              const isRahul = speaker.includes("Rahul");
              const isPriya = speaker.includes("Priya");
              const isAlex = speaker.includes("Alex");

              return (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-1 text-xs"
                >
                  <div className="flex items-center gap-2">
                    {timestamp && (
                      <span className="text-[10px] font-mono text-slate-500">{timestamp}</span>
                    )}
                    <span
                      className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                        isRahul
                          ? "bg-blue-950 text-blue-300 border border-blue-800"
                          : isPriya
                          ? "bg-purple-950 text-purple-300 border border-purple-800"
                          : isAlex
                          ? "bg-cyan-950 text-cyan-300 border border-cyan-800"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {speaker}
                    </span>
                  </div>
                  <p className="text-slate-300 pl-1 leading-relaxed">{text}</p>
                </div>
              );
            })
          ) : (
            <p className="text-xs text-slate-500 text-center py-6">
              No transcript lines match your search filter.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
};
