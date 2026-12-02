import React from "react";
import { TaskStatus } from "../../lib/types";

interface BadgeProps {
  status: TaskStatus | string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const StatusBadge: React.FC<BadgeProps> = ({ status, size = "md", className = "" }) => {
  let colorStyles = "bg-slate-800/80 text-slate-300 border-slate-700";

  switch (status) {
    case "Assigned":
      colorStyles = "bg-cyan-950/70 text-cyan-300 border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.15)]";
      break;
    case "In Progress":
      colorStyles = "bg-indigo-950/70 text-indigo-300 border-indigo-500/40 shadow-[0_0_12px_rgba(99,102,241,0.15)]";
      break;
    case "Delayed":
      colorStyles = "bg-amber-950/70 text-amber-300 border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.15)]";
      break;
    case "Blocked":
      colorStyles = "bg-rose-950/70 text-rose-300 border-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.15)]";
      break;
    case "Completed":
      colorStyles = "bg-emerald-950/70 text-emerald-300 border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.15)]";
      break;
    case "Reopened":
      colorStyles = "bg-purple-950/70 text-purple-300 border-purple-500/40 shadow-[0_0_12px_rgba(168,85,247,0.15)]";
      break;
  }

  const sizeStyles = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-xs font-medium",
    lg: "px-3 py-1.5 text-sm font-semibold",
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border transition-all duration-200 ${sizeStyles} ${colorStyles} ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "Completed"
            ? "bg-emerald-400"
            : status === "Blocked"
            ? "bg-rose-400"
            : status === "In Progress"
            ? "bg-indigo-400"
            : status === "Delayed"
            ? "bg-amber-400"
            : status === "Reopened"
            ? "bg-purple-400"
            : "bg-cyan-400"
        }`}
      />
      {status}
    </span>
  );
};
