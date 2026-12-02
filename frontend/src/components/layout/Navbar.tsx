import React, { useState } from "react";
import {
  Search,
  Bell,
  User,
  ChevronDown,
  Menu,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  Sliders,
} from "lucide-react";

import { User as UserType } from "../../lib/types";

interface NavbarProps {
  currentUser?: UserType | null;
  isDemoMode?: boolean;
  onToggleDemoMode?: (enabled: boolean) => void;
  onSearchChange?: (query: string) => void;
  onOpenUploadModal?: () => void;
  onOpenMobileMenu?: () => void;
  onLogout?: () => void;
  onNavigateTab?: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  isDemoMode = false,
  onToggleDemoMode,
  onSearchChange,
  onOpenUploadModal,
  onOpenMobileMenu,
  onLogout,
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const userName = currentUser?.full_name || "Alex Rivera";
  const userEmail = currentUser?.email || "alex.rivera@example.com";
  const userInitials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    if (onSearchChange) {
      onSearchChange(e.target.value);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 bg-[#080c14]/80 backdrop-blur-md border-b border-slate-800/80">
      {/* Mobile Drawer Trigger & Title */}
      <div className="flex items-center gap-3 lg:hidden">
        <button
          onClick={onOpenMobileMenu}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="font-semibold text-sm text-slate-100">AI Action Tracker</span>
      </div>

      {/* Global Search Bar */}
      <div className="hidden sm:flex items-center flex-1 max-w-md mx-4">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearch}
            placeholder="Search meetings, tasks, or owners... (e.g. OAuth2, Rahul)"
            className="w-full h-10 pl-10 pr-16 bg-slate-900/80 border border-slate-800/90 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/40 transition-all"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-400">
            <span>Ctrl</span>
            <span>K</span>
          </div>
        </div>
      </div>

      {/* Right Action Controls */}
      <div className="flex items-center gap-3">
        {/* Explicit Demo Data Toggle Button */}
        {onToggleDemoMode && (
          <button
            onClick={() => onToggleDemoMode(!isDemoMode)}
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              isDemoMode
                ? "bg-amber-500/20 border-amber-500/50 text-amber-300 hover:bg-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.2)]"
                : "bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600"
            }`}
            title="Toggle pre-populated demo dataset vs genuinely empty state"
          >
            <span>{isDemoMode ? "🧪 Demo Data Active" : "📦 Load Demo Data"}</span>
          </button>
        )}

        {/* Upload Action Button */}
        {onOpenUploadModal && (
          <button
            onClick={onOpenUploadModal}
            className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-medium text-xs shadow-[0_0_15px_rgba(6,182,212,0.25)] transition-all transform active:scale-95"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Upload Meeting
          </button>
        )}

        {/* Notifications Icon Button */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfileMenu(false);
            }}
            className="relative p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          </button>

          {/* Notifications Dropdown Panel */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 glass-panel rounded-2xl border border-slate-800 bg-slate-900/95 p-4 shadow-2xl z-50">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="font-semibold text-xs text-slate-200">Recent AI Notifications</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800">
                  2 New
                </span>
              </div>
              <div className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-800/40 border border-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-200 font-medium">Task TSK-101 Marked Completed</p>
                    <p className="text-slate-400 text-[11px]">Rahul verified OAuth endpoint in MTG-004.</p>
                    <span className="text-[10px] text-slate-500">10m ago</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-800/40 border border-slate-800">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-200 font-medium">Task TSK-104 Flagged Blocked</p>
                    <p className="text-slate-400 text-[11px]">Kavita reported DB migration script deadlock.</p>
                    <span className="text-[10px] text-slate-500">1h ago</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-slate-800/60 transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-inner">
              {userInitials}
            </div>
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-semibold text-slate-200 leading-tight">{userName}</span>
              <span className="text-[10px] text-slate-400 font-mono">Project Owner</span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </button>

          {/* Profile Menu Dropdown */}
          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 glass-panel rounded-2xl border border-slate-800 bg-slate-900/95 p-2 shadow-2xl z-50 text-xs text-slate-300">
              <div className="px-3 py-2 border-b border-slate-800 mb-1">
                <p className="font-semibold text-slate-100">{userName}</p>
                <p className="text-slate-400 text-[11px] font-mono truncate">{userEmail}</p>
              </div>
              <button
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800 text-left transition-colors"
                onClick={() => {
                  setShowProfileMenu(false);
                  if (onNavigateTab) onNavigateTab("team");
                }}
              >
                <User className="w-4 h-4 text-slate-400" />
                <span>Team Management</span>
              </button>
              <button
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800 text-left transition-colors"
                onClick={() => {
                  setShowProfileMenu(false);
                  if (onNavigateTab) onNavigateTab("settings");
                }}
              >
                <Sliders className="w-4 h-4 text-slate-400" />
                <span>Settings & Preferences</span>
              </button>
              <div className="border-t border-slate-800 my-1" />
              {onLogout && (
                <button
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-rose-400 hover:bg-rose-950/40 text-left transition-colors"
                  onClick={() => {
                    setShowProfileMenu(false);
                    onLogout();
                  }}
                >
                  <LogOut className="w-4 h-4 text-rose-400" />
                  <span>Log Out Session</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
