import React, { useState } from "react";
import { Settings, User, Bell, Palette, Shield, Info, Check } from "lucide-react";
import { Card } from "../ui/Card";

export const SettingsView: React.FC = () => {
  const [accentColor, setAccentColor] = useState<string>("cyan");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [autoSaveMock, setAutoSaveMock] = useState(true);

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-2">
          <Settings className="w-6 h-6 text-cyan-400" />
          Workspace Settings & Preferences
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Customize your local UI workspace appearance and review team integration configurations.
        </p>
      </div>

      {/* User Profile & Account Settings Panel */}
      <Card className="space-y-4">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
          <div className="p-2.5 rounded-xl bg-cyan-950 border border-cyan-500/30 text-cyan-400">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">User Profile & Active Session</h3>
            <p className="text-xs text-slate-400">Account identity and active project workspace details</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase">Logged-in User</span>
            <p className="font-semibold text-slate-200">Alex Rivera</p>
            <p className="text-slate-400 font-mono text-[11px]">alex.rivera@example.com</p>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
            <span className="text-[10px] font-mono text-slate-500 uppercase">Assigned Project Role</span>
            <p className="font-semibold text-cyan-400">Project Owner</p>
            <p className="text-slate-400 text-[11px]">Full access to team management & project graph</p>
          </div>
        </div>
      </Card>

      {/* Theme Appearance Preview */}
      <Card className="space-y-4">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
          <div className="p-2.5 rounded-xl bg-cyan-950 border border-cyan-500/30 text-cyan-400">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Theme & UI Accent Color</h3>
            <p className="text-xs text-slate-400">Select active gradient highlight tokens</p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <span className="text-slate-300 font-medium">Primary Accent Preset</span>
          <div className="flex flex-wrap gap-3">
            {[
              { id: "cyan", name: "Electric Cyan & Blue", color: "from-cyan-500 to-blue-600" },
              { id: "violet", name: "Deep Violet & Purple", color: "from-purple-500 to-indigo-600" },
              { id: "emerald", name: "Neon Emerald & Teal", color: "from-emerald-500 to-teal-600" },
            ].map((preset) => (
              <button
                key={preset.id}
                onClick={() => setAccentColor(preset.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                  accentColor === preset.id
                    ? "border-cyan-500 bg-slate-900 text-slate-100 shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                    : "border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700"
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-full bg-gradient-to-r ${preset.color}`} />
                <span>{preset.name}</span>
                {accentColor === preset.id && <Check className="w-3.5 h-3.5 text-cyan-400 ml-1" />}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Local Notification Toggles */}
      <Card className="space-y-4">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
          <div className="p-2.5 rounded-xl bg-indigo-950 border border-indigo-500/30 text-indigo-400">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Local Notifications Preview</h3>
            <p className="text-xs text-slate-400">Frontend simulation preferences</p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800">
            <div>
              <p className="font-semibold text-slate-200">Show Task Status Alert Toasts</p>
              <p className="text-slate-400 text-[11px]">Display mock alerts when task state transitions occur</p>
            </div>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="w-4 h-4 accent-cyan-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800">
            <div>
              <p className="font-semibold text-slate-200">Local Mock Data Auto-refresh</p>
              <p className="text-slate-400 text-[11px]">Simulate asynchronous backend API latency</p>
            </div>
            <input
              type="checkbox"
              checked={autoSaveMock}
              onChange={(e) => setAutoSaveMock(e.target.checked)}
              className="w-4 h-4 accent-cyan-500 cursor-pointer"
            />
          </div>
        </div>
      </Card>

      {/* Backend Integration Contract Note */}
      <Card className="p-4 bg-slate-950/80 border border-slate-800 text-xs text-slate-400 space-y-2">
        <div className="flex items-center gap-2 text-cyan-400 font-semibold">
          <Shield className="w-4 h-4" />
          <span>Backend & Database Integration Info</span>
        </div>
        <p className="leading-relaxed">
          Server-side authentication, password changes, database persistence, and vector store configurations are maintained independently by Member 2 and Member 3. Frontend preferences above are saved in browser state.
        </p>
      </Card>
    </div>
  );
};
