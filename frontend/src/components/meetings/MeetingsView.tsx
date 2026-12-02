import React, { useState } from "react";
import { motion } from "framer-motion";
import { Search, Filter, Video, Clock, CheckSquare, Sparkles, ChevronRight, FileX } from "lucide-react";
import { Card } from "../ui/Card";
import { Meeting } from "../../lib/types";

interface MeetingsViewProps {
  meetings: Meeting[];
  onOpenMeeting: (meeting: Meeting) => void;
  onOpenUploadModal: () => void;
}

export const MeetingsView: React.FC<MeetingsViewProps> = ({
  meetings,
  onOpenMeeting,
  onOpenUploadModal,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  const filteredMeetings = meetings.filter((meeting) => {
    const matchesSearch =
      meeting.meeting_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (meeting.project_name && meeting.project_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      meeting.transcript.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || meeting.processing_status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Video className="w-6 h-6 text-cyan-400" />
            Meetings Workspace
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Browse indexed meeting recordings, transcripts, decisions, and multi-agent task extraction metrics.
          </p>
        </div>

        <button
          onClick={onOpenUploadModal}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium text-xs shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <Sparkles className="w-4 h-4" />
          Upload Meeting
        </button>
      </div>

      {/* Filter & Search Bar */}
      <Card className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search meeting titles, transcripts..."
            className="w-full h-10 pl-10 pr-4 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Filter:</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/60"
          >
            <option value="All">All Processing Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Processing">Processing</option>
            <option value="Queued">Queued</option>
          </select>
        </div>
      </Card>

      {/* Meetings Grid */}
      {filteredMeetings.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMeetings.map((mtg, idx) => (
            <motion.div
              key={mtg.meeting_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card
                glowColor="cyan"
                onClick={() => onOpenMeeting(mtg)}
                className="h-full flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-mono text-cyan-400 px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800">
                      {mtg.meeting_id}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 text-[10px] border border-emerald-800 font-medium">
                      {mtg.processing_status || "Completed"}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-100 group-hover:text-cyan-300 transition-colors line-clamp-2">
                    {mtg.meeting_title}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {mtg.summary || "Transcript indexed and temporal task state mapped."}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      {mtg.duration_minutes} mins
                    </span>
                    <span className="flex items-center gap-1.5 text-cyan-400">
                      <CheckSquare className="w-3.5 h-3.5" />
                      {mtg.extracted_tasks_count || 0} tasks
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
                    <span>{mtg.meeting_date}</span>
                    <span className="text-cyan-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-1 font-medium text-[11px]">
                      View details <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <Card className="p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-3xl bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto shadow-[0_0_20px_rgba(6,182,212,0.15)]">
            <Video className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">
              {meetings.length === 0 ? "No meetings uploaded yet" : "No meetings match search criteria"}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
              {meetings.length === 0
                ? "Upload meeting audio, video, or transcript files to extract task assignments, decisions, and temporal progress updates."
                : "Try clearing search keywords or changing the status filter dropdown."}
            </p>
          </div>
          {meetings.length === 0 ? (
            <button
              onClick={onOpenUploadModal}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              Upload Your First Meeting
            </button>
          ) : (
            <button
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("All");
              }}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium hover:bg-slate-700 transition-colors"
            >
              Clear Filters
            </button>
          )}
        </Card>
      )}
    </div>
  );
};
