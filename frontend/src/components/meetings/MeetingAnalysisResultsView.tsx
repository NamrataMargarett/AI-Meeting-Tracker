import React, { useState, useEffect } from "react";
import { Sparkles, CheckCircle, AlertTriangle, HelpCircle, ArrowLeft, Users, Calendar, CheckSquare, Layers, ShieldAlert, Edit3, Save } from "lucide-react";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/Badge";
import { MeetingAnalysis, ExtractedTask, TaskStatus } from "../../lib/types";
import { getMeetingAnalysis, confirmAllMeetingExtractions } from "../../lib/services/api";

interface MeetingAnalysisResultsViewProps {
  meetingId: string;
  onBack: () => void;
  onConfirmSuccess?: () => void;
}

export const MeetingAnalysisResultsView: React.FC<MeetingAnalysisResultsViewProps> = ({
  meetingId,
  onBack,
  onConfirmSuccess,
}) => {
  const [analysis, setAnalysis] = useState<MeetingAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [editedOwner, setEditedOwner] = useState("");
  const [editedDeadline, setEditedDeadline] = useState("");
  const [editedStatus, setEditedStatus] = useState<TaskStatus>("Assigned");
  const [commitFeedback, setCommitFeedback] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    getMeetingAnalysis(meetingId).then((data) => {
      setAnalysis(data);
      setIsLoading(false);
    });
  }, [meetingId]);

  const handleStartEdit = (task: ExtractedTask) => {
    setEditingTask(task.extraction_id);
    setEditedOwner(task.identified_owner);
    setEditedDeadline(task.deadline);
    setEditedStatus(task.proposed_status);
  };

  const handleSaveEdit = (task: ExtractedTask) => {
    if (!analysis) return;
    const updatedTasks = analysis.extracted_tasks.map((t) =>
      t.extraction_id === task.extraction_id
        ? {
            ...t,
            identified_owner: editedOwner.trim() || "Not identified",
            deadline: editedDeadline.trim() || "Not specified",
            proposed_status: editedStatus,
            needs_review: false,
            confirmed: true,
          }
        : t
    );
    setAnalysis({ ...analysis, extracted_tasks: updatedTasks });
    setEditingTask(null);
  };

  const handleConfirmAll = async () => {
    if (!analysis) return;
    const res = await confirmAllMeetingExtractions(analysis.meeting_id);
    setCommitFeedback(res.message);
    setAnalysis({ ...analysis, status: "Confirmed" });
    if (onConfirmSuccess) {
      setTimeout(onConfirmSuccess, 1200);
    }
  };

  if (isLoading || !analysis) {
    return (
      <Card className="p-8 text-center text-xs text-slate-400 animate-pulse space-y-3">
        <Sparkles className="w-6 h-6 text-cyan-400 mx-auto animate-spin" />
        <p>Analyzing meeting transcript via Multi-Agent AI pipeline...</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 text-[10px] font-mono border border-cyan-800">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              AI Multi-Agent Meeting Extraction Results
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-100 mt-1">
              {analysis.meeting_title}
            </h1>
          </div>
        </div>

        <button
          onClick={handleConfirmAll}
          disabled={analysis.status === "Confirmed"}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-semibold text-xs shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all flex items-center gap-2 disabled:opacity-50 shrink-0"
        >
          <CheckCircle className="w-4 h-4" />
          {analysis.status === "Confirmed" ? "Confirmed & Committed to Graph" : "Confirm All & Commit to Graph"}
        </button>
      </div>

      {commitFeedback && (
        <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{commitFeedback}</span>
        </div>
      )}

      {/* Grid Layout: Identified Participants & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Identified Participants */}
        <Card className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-100 uppercase tracking-wider flex items-center gap-2 font-mono">
            <Users className="w-4 h-4 text-cyan-400" />
            Identified Speakers / Participants
          </h3>
          <div className="flex flex-wrap gap-2">
            {analysis.participants.map((name, idx) => (
              <span
                key={idx}
                className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-medium text-slate-200 flex items-center gap-2"
              >
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                {name}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 pt-1">
            Speakers identified automatically from transcript speech patterns.
          </p>
        </Card>

        {/* AI Key Decisions */}
        <Card className="lg:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold text-slate-100 uppercase tracking-wider flex items-center gap-2 font-mono">
            <CheckSquare className="w-4 h-4 text-emerald-400" />
            Extracted Meeting Decisions
          </h3>
          <ul className="space-y-2 text-xs">
            {analysis.decisions.map((dec, idx) => (
              <li key={idx} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-300 flex items-start gap-2">
                <span className="text-cyan-400 font-bold">•</span>
                <span>{dec}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Main Extracted Tasks Table */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Extracted Action Items & Assigned Responsibilities
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Review, edit, and confirm task assignments extracted directly from transcript.
            </p>
          </div>
          <span className="text-[10px] px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-400 font-mono">
            {analysis.extracted_tasks.length} Extracted Items
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[10px]">
              <tr>
                <th className="pb-3 font-semibold">Extracted Task Name</th>
                <th className="pb-3 font-semibold">Identified Owner</th>
                <th className="pb-3 font-semibold">Deadline</th>
                <th className="pb-3 font-semibold">Proposed Status</th>
                <th className="pb-3 font-semibold">AI Confidence</th>
                <th className="pb-3 font-semibold text-right">Review & Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {analysis.extracted_tasks.map((task) => {
                const isEditing = editingTask === task.extraction_id;
                const isOwnerUnidentified = task.identified_owner === "Not identified" || task.identified_owner === "Unknown";
                const isDeadlineUnspecified = task.deadline === "Not specified";

                return (
                  <tr key={task.extraction_id} className="hover:bg-slate-900/40 transition-colors">
                    {/* Task Name */}
                    <td className="py-3 pr-3 font-semibold text-slate-200 max-w-xs truncate">
                      {task.task_name}
                    </td>

                    {/* Identified Owner */}
                    <td className="py-3 pr-3 font-medium">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedOwner}
                          onChange={(e) => setEditedOwner(e.target.value)}
                          className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs w-36"
                        />
                      ) : isOwnerUnidentified ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-800 text-[10px] font-mono flex items-center gap-1 w-fit">
                          <HelpCircle className="w-3 h-3" />
                          Not identified
                        </span>
                      ) : (
                        <span className="text-slate-200 font-mono">{task.identified_owner}</span>
                      )}
                    </td>

                    {/* Deadline */}
                    <td className="py-3 pr-3 font-mono">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedDeadline}
                          onChange={(e) => setEditedDeadline(e.target.value)}
                          className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs w-28"
                        />
                      ) : isDeadlineUnspecified ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-slate-400 border border-slate-800 text-[10px]">
                          Not specified
                        </span>
                      ) : (
                        <span className="text-slate-300">{task.deadline}</span>
                      )}
                    </td>

                    {/* Proposed Status */}
                    <td className="py-3 pr-3">
                      {isEditing ? (
                        <select
                          value={editedStatus}
                          onChange={(e) => setEditedStatus(e.target.value as TaskStatus)}
                          className="px-2 py-1 bg-slate-950 border border-slate-700 rounded text-slate-200 text-xs"
                        >
                          <option value="Assigned">Assigned</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Delayed">Delayed</option>
                          <option value="Blocked">Blocked</option>
                          <option value="Completed">Completed</option>
                          <option value="Reopened">Reopened</option>
                        </select>
                      ) : (
                        <StatusBadge status={task.proposed_status} size="sm" />
                      )}
                    </td>

                    {/* AI Confidence */}
                    <td className="py-3 pr-3 font-mono">
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-bold ${task.confidence_score >= 80 ? "text-emerald-400" : "text-amber-400"}`}>
                          {task.confidence_score}%
                        </span>
                        {task.needs_review && (
                          <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 text-[9px] border border-amber-800 flex items-center gap-1">
                            <AlertTriangle className="w-2.5 h-2.5" /> Needs Review
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Review & Edit Actions */}
                    <td className="py-3 text-right">
                      {isEditing ? (
                        <button
                          onClick={() => handleSaveEdit(task)}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-white font-medium text-xs flex items-center gap-1 ml-auto"
                        >
                          <Save className="w-3.5 h-3.5" /> Save
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStartEdit(task)}
                          className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs flex items-center gap-1 ml-auto transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Review / Correct
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Progress Updates & Blockers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-100 uppercase tracking-wider flex items-center gap-2 font-mono">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            Progress Updates Extracted
          </h3>
          <ul className="space-y-2 text-xs">
            {analysis.progress_updates.map((prog, idx) => (
              <li key={idx} className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-300">
                {prog}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-100 uppercase tracking-wider flex items-center gap-2 font-mono">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            Identified Blockers & Risks
          </h3>
          <ul className="space-y-2 text-xs">
            {analysis.blockers.map((blk, idx) => (
              <li key={idx} className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300">
                {blk}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};
