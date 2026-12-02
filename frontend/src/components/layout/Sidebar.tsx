import React from "react";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Video,
  CheckSquare,
  GitCommit,
  FolderKanban,
  Network,
  Users,
  Settings,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  LogOut,
} from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen,
  onLogout,
}) => {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "meetings", label: "Meetings", icon: Video },
    { id: "tasks", label: "Tasks", icon: CheckSquare },
    { id: "timeline", label: "Task Timeline", icon: GitCommit },
    { id: "projects", label: "Projects", icon: FolderKanban },
    { id: "knowledge-graph", label: "Knowledge Graph", icon: Network },
    { id: "team", label: "Team Management", icon: Users },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const handleNavClick = (id: string) => {
    setActiveTab(id);
    setIsMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 flex flex-col border-r border-slate-800/80 bg-[#080c14] transition-all duration-300 ${
          isCollapsed ? "w-20" : "w-64"
        } ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-[0_0_15px_rgba(6,182,212,0.4)] shrink-0">
              <BrainCircuit className="w-6 h-6 text-white" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col">
                <span className="font-bold text-sm text-slate-100 leading-tight tracking-tight flex items-center gap-1">
                  AI Action Tracker
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                </span>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">
                  Multi-Agent Graph
                </span>
              </div>
            )}
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`relative flex items-center w-full h-11 px-3 rounded-xl transition-all duration-200 group ${
                  isActive
                    ? "text-cyan-400 font-medium"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                } ${isCollapsed ? "justify-center px-0" : "gap-3"}`}
                title={isCollapsed ? item.label : undefined}
              >
                {/* Framer Motion Active Indicator */}
                {isActive && (
                  <motion.div
                    layoutId="activeTabBackground"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-500/15 to-blue-500/10 border border-cyan-500/30"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}

                <Icon
                  className={`w-5 h-5 shrink-0 transition-colors ${
                    isActive ? "text-cyan-400" : "text-slate-400 group-hover:text-slate-200"
                  }`}
                />

                {!isCollapsed && (
                  <span className="text-sm truncate relative z-10">{item.label}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Logout Action Button */}
        {onLogout && (
          <div className="p-3 border-t border-slate-800/80">
            <button
              onClick={onLogout}
              className={`flex items-center w-full h-10 px-3 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-all font-medium text-xs ${
                isCollapsed ? "justify-center px-0" : "gap-3"
              }`}
              title={isCollapsed ? "Logout" : undefined}
            >
              <LogOut className="w-4 h-4 shrink-0 text-rose-400" />
              {!isCollapsed && <span>Log Out</span>}
            </button>
          </div>
        )}
      </aside>
    </>
  );
};
