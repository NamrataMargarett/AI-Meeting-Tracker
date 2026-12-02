import React, { useState } from "react";
import { motion } from "framer-motion";
import { FolderKanban, CheckSquare, AlertOctagon, User, Calendar, ChevronRight, Layers, Video, Sparkles } from "lucide-react";
import { Card } from "../ui/Card";
import { Modal } from "../ui/Modal";
import { StatusBadge } from "../ui/Badge";
import { Project, Task, Meeting } from "../../lib/types";

interface ProjectsViewProps {
  projects: Project[];
  tasks: Task[];
  meetings: Meeting[];
  onOpenTask: (task: Task) => void;
  onOpenMeeting: (meeting: Meeting) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  tasks,
  meetings,
  onOpenTask,
  onOpenMeeting,
}) => {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-2">
          <FolderKanban className="w-6 h-6 text-cyan-400" />
          Projects Portfolio
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          High-level project state aggregated from meeting transcripts and task dependencies.
        </p>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project, idx) => {
          // Calculate project progress from tasks array
          const projectTasks = tasks.filter((t) => t.project_id === project.project_id);
          const totalTasks = projectTasks.length || project.total_tasks || 1;
          const completedTasks = projectTasks.filter((t) => t.status === "Completed").length;
          const blockedTasks = projectTasks.filter((t) => t.status === "Blocked").length;
          const progressPercent = Math.round((completedTasks / totalTasks) * 100);

          return (
            <motion.div
              key={project.project_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card
                glowColor="violet"
                onClick={() => setSelectedProject(project)}
                className="h-full flex flex-col justify-between space-y-4 cursor-pointer group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-purple-400 px-2 py-0.5 rounded bg-purple-950/80 border border-purple-800">
                      {project.project_id}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-400 text-[10px] border border-emerald-800 font-medium">
                      {project.status}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-100 group-hover:text-purple-300 transition-colors">
                    {project.project_name}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                    {project.description}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-800/80">
                  {/* Calculated Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span>Project Progress</span>
                      <span className="font-mono font-bold text-purple-400">{progressPercent}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${progressPercent}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 shadow-[0_0_10px_rgba(168,85,247,0.4)]"
                      />
                    </div>
                  </div>

                  {/* Metrics Badges */}
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                      <span className="text-[10px] text-slate-400 block">Total</span>
                      <span className="font-bold text-slate-200">{totalTasks}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                      <span className="text-[10px] text-slate-400 block">Done</span>
                      <span className="font-bold text-emerald-400">{completedTasks}</span>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                      <span className="text-[10px] text-slate-400 block">Blocked</span>
                      <span className="font-bold text-rose-400">{blockedTasks}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-purple-400 font-medium pt-1">
                    <span className="flex items-center gap-1 text-slate-400 text-[11px]">
                      <User className="w-3.5 h-3.5 text-slate-500" />
                      Lead: {project.lead}
                    </span>
                    <span className="group-hover:translate-x-0.5 transition-transform flex items-center gap-1 text-[11px]">
                      View details <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Project Details Modal */}
      {selectedProject && (
        <Modal
          isOpen={!!selectedProject}
          onClose={() => setSelectedProject(null)}
          title={`Project Details: ${selectedProject.project_name}`}
          maxWidth="max-w-2xl"
        >
          <div className="space-y-4 text-xs">
            <div className="space-y-1">
              <span className="text-slate-400">Description</span>
              <p className="text-slate-200 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                {selectedProject.description}
              </p>
            </div>

            {/* Related Tasks */}
            <div className="space-y-2">
              <h4 className="font-semibold text-slate-200 flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-cyan-400" />
                Project Tasks ({tasks.filter((t) => t.project_id === selectedProject.project_id).length})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {tasks
                  .filter((t) => t.project_id === selectedProject.project_id)
                  .map((task) => (
                    <div
                      key={task.task_id}
                      onClick={() => {
                        setSelectedProject(null);
                        onOpenTask(task);
                      }}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/40 cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-cyan-400 font-bold">{task.task_id}</span>
                        <span className="font-medium text-slate-200">{task.task_name}</span>
                      </div>
                      <StatusBadge status={task.status} size="sm" />
                    </div>
                  ))}
              </div>
            </div>

            {/* Related Meetings */}
            <div className="space-y-2">
              <h4 className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Video className="w-4 h-4 text-purple-400" />
                Recent Meetings ({meetings.filter((m) => m.project_id === selectedProject.project_id).length})
              </h4>
              <div className="space-y-2">
                {meetings
                  .filter((m) => m.project_id === selectedProject.project_id)
                  .map((mtg) => (
                    <div
                      key={mtg.meeting_id}
                      onClick={() => {
                        setSelectedProject(null);
                        onOpenMeeting(mtg);
                      }}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-500/40 cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-200">{mtg.meeting_title}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{mtg.meeting_date}</p>
                      </div>
                      <span className="text-cyan-400 text-[11px] font-mono">
                        {mtg.extracted_tasks_count} tasks
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
