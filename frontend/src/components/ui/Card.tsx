import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hoverEffect?: boolean;
  glowColor?: "blue" | "cyan" | "violet" | "none";
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = "",
  hoverEffect = true,
  glowColor = "none",
  onClick,
}) => {
  const glowClasses = {
    blue: "hover:border-blue-500/40 hover:shadow-[0_0_25px_rgba(59,130,246,0.15)]",
    cyan: "hover:border-cyan-500/40 hover:shadow-[0_0_25px_rgba(6,182,212,0.15)]",
    violet: "hover:border-purple-500/40 hover:shadow-[0_0_25px_rgba(168,85,247,0.15)]",
    none: "hover:border-slate-700",
  }[glowColor];

  return (
    <div
      onClick={onClick}
      className={`glass-panel rounded-xl p-5 border border-slate-800/80 bg-slate-900/60 backdrop-blur-md transition-all duration-300 ${
        hoverEffect ? `hover:-translate-y-0.5 ${glowClasses}` : ""
      } ${onClick ? "cursor-pointer" : ""} ${className}`}
    >
      {children}
    </div>
  );
};
