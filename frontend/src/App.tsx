import React, { useState, useEffect } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { Navbar } from "./components/layout/Navbar";
import { DashboardView } from "./components/dashboard/DashboardView";
import { MeetingsView } from "./components/meetings/MeetingsView";
import { MeetingDetailsView } from "./components/meetings/MeetingDetailsView";
import { MeetingAnalysisResultsView } from "./components/meetings/MeetingAnalysisResultsView";
import { MeetingUploadModal } from "./components/meetings/MeetingUploadModal";
import { TasksView } from "./components/tasks/TasksView";
import { TaskDetailsView } from "./components/tasks/TaskDetailsView";
import { TimelineView } from "./components/timeline/TimelineView";
import { ProjectsView } from "./components/projects/ProjectsView";
import { KnowledgeGraphView } from "./components/knowledge-graph/KnowledgeGraphView";
import { TeamManagementView } from "./components/team/TeamManagementView";
import { SettingsView } from "./components/settings/SettingsView";
import { LoginView } from "./components/auth/LoginView";
import { SignUpView } from "./components/auth/SignUpView";
import { OnboardingView } from "./components/auth/OnboardingView";

import { Meeting, Task, Project, GraphNode, GraphEdge, User } from "./lib/types";
import {
  getMeetings,
  getTasks,
  getProjects,
  getProjectGraph,
  setDemoModeState,
  getDemoModeState,
  addUserProject,
} from "./lib/services/api";
import { getCurrentUser, signOut } from "./lib/services/authService";

export function App() {
  // Auth & Session State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authScreen, setAuthScreen] = useState<"login" | "signup" | "onboarding" | "app">("login");
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  // App Routing & Layout State
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);

  // Loaded Application Data State (Empty by default)
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [graphData, setGraphData] = useState<{ nodes: GraphNode[]; edges: GraphEdge[] }>({
    nodes: [],
    edges: [],
  });

  // Selected Detail Views State
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [selectedAnalysisMeetingId, setSelectedAnalysisMeetingId] = useState<string>("");

  const refreshData = async () => {
    const m = await getMeetings();
    const t = await getTasks();
    const p = await getProjects();
    const g = await getProjectGraph("PRJ-USER");
    setMeetings(m);
    setTasks(t);
    setProjects(p);
    setGraphData(g);
    if (p.length > 0 && !activeProject) {
      setActiveProject(p[0]);
    }
  };

  useEffect(() => {
  const initializeApp = async () => {
    const user = await getCurrentUser();

    if (!user) {
      setAuthScreen("login");
      return;
    }

    setCurrentUser(user);

    const savedProjects = await getProjects();
    setProjects(savedProjects);

    if (savedProjects.length === 0) {
      setAuthScreen("onboarding");
    } else {
      setActiveProject(savedProjects[0]);
      setAuthScreen("app");
    }

    await refreshData();
  };

  initializeApp();
}, []);

  const handleToggleDemoMode = (enabled: boolean) => {
    setDemoModeState(enabled);
    setIsDemoMode(enabled);
    refreshData();
  };

 const handleLoginSuccess = async (user: User) => {
  setCurrentUser(user);
  setActiveTab("dashboard");

  const savedProjects = await getProjects();
  setProjects(savedProjects);

  if (savedProjects.length === 0) {
    setAuthScreen("onboarding");
  } else {
    setActiveProject(savedProjects[0]);
    setAuthScreen("app");
  }

  await refreshData();
};

  const handleSignUpSuccess = (user: User) => {
    setCurrentUser(user);
    setAuthScreen("onboarding");
  };

  const handleCompleteOnboarding = async (project: Project) => {
    await addUserProject(project);
    setActiveProject(project);
    setAuthScreen("app");
    setActiveTab("dashboard");
    refreshData();
  };

  const handleUploadSuccess = (meetingId: string) => {
    refreshData();
    setSelectedAnalysisMeetingId(meetingId);
    setActiveTab("meeting-analysis-results");
  };

  const handleLogout = async () => {
    await signOut();
    setCurrentUser(null);
    setAuthScreen("login");
    setSelectedMeeting(null);
    setSelectedTask(null);
  };

  const handleOpenMeeting = (meeting: Meeting) => {
    setSelectedMeeting(meeting);
    setActiveTab("meeting-details");
  };

  const handleOpenMeetingById = (meetingId: string) => {
    const found = meetings.find((m) => m.meeting_id === meetingId) || null;
    setSelectedMeeting(found);
    setActiveTab("meeting-details");
  };

  const handleOpenAnalysisResults = (meetingId: string) => {
    setSelectedAnalysisMeetingId(meetingId);
    setActiveTab("meeting-analysis-results");
  };

  const handleOpenTask = (task: Task) => {
    setSelectedTask(task);
    setActiveTab("task-details");
  };

  const handleOpenTaskById = (taskId: string) => {
    const found = tasks.find((t) => t.task_id === taskId) || null;
    setSelectedTask(found);
    setActiveTab("task-details");
  };

  // Render Unauthenticated Login Screen
  if (authScreen === "login") {
    return (
      <LoginView
        onLoginSuccess={handleLoginSuccess}
        onNavigateToSignUp={() => setAuthScreen("signup")}
      />
    );
  }

  // Render Sign Up Screen
  if (authScreen === "signup") {
    return (
      <SignUpView
        onSignUpSuccess={handleSignUpSuccess}
        onNavigateToLogin={() => setAuthScreen("login")}
      />
    );
  }

  // Render First-Time Onboarding Screen
  if (authScreen === "onboarding" && currentUser) {
    return (
      <OnboardingView
        user={currentUser}
        onCompleteOnboarding={handleCompleteOnboarding}
      />
    );
  }

  // Render Main AI Meeting Action Tracker Workspace
  return (
    <div className="min-h-screen bg-[#070a12] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab !== "meeting-details") setSelectedMeeting(null);
          if (tab !== "task-details") setSelectedTask(null);
        }}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        isMobileOpen={isMobileMenuOpen}
        setIsMobileOpen={setIsMobileMenuOpen}
        onLogout={handleLogout}
      />

      {/* Main Area Container */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ${
          isSidebarCollapsed ? "lg:pl-20" : "lg:pl-64"
        }`}
      >
        {/* Top Navbar */}
        <Navbar
          currentUser={currentUser}
          isDemoMode={isDemoMode}
          onToggleDemoMode={handleToggleDemoMode}
          onOpenUploadModal={() => setIsUploadModalOpen(true)}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onLogout={handleLogout}
          onNavigateTab={setActiveTab}
        />

        {/* Demo Data Banner when active */}
        {isDemoMode && (
          <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 flex items-center justify-between text-xs text-amber-300">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-500/30 font-bold font-mono text-[10px] text-amber-200">
                DEMO DATA ACTIVE
              </span>
              <span>Displaying pre-populated sample meetings & tasks (Nexus AI Core Gateway). Real uploads are kept separate.</span>
            </div>
            <button
              onClick={() => handleToggleDemoMode(false)}
              className="px-2.5 py-1 rounded bg-amber-500/30 hover:bg-amber-500/50 text-amber-100 font-medium transition-colors"
            >
              Clear Demo Data & Return to Empty State
            </button>
          </div>
        )}

        {/* Dynamic Workspace Router */}
        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === "dashboard" && (
            <DashboardView
              meetings={meetings}
              tasks={tasks}
              projects={projects}
              isDemoMode={isDemoMode}
              onNavigate={setActiveTab}
              onOpenMeeting={handleOpenMeeting}
              onOpenTask={handleOpenTask}
              onOpenUploadModal={() => setIsUploadModalOpen(true)}
              onToggleDemoMode={handleToggleDemoMode}
            />
          )}

          {activeTab === "meetings" && (
            <MeetingsView
              meetings={meetings}
              onOpenMeeting={handleOpenMeeting}
              onOpenUploadModal={() => setIsUploadModalOpen(true)}
            />
          )}

          {activeTab === "meeting-details" && (
            <MeetingDetailsView
              meeting={selectedMeeting}
              tasks={tasks}
              onBack={() => setActiveTab("meetings")}
              onOpenTask={handleOpenTask}
              onOpenAnalysisResults={handleOpenAnalysisResults}
            />
          )}

          {activeTab === "meeting-analysis-results" && (
            <MeetingAnalysisResultsView
              meetingId={selectedAnalysisMeetingId}
              onBack={() => setActiveTab("meetings")}
              onConfirmSuccess={() => {
                refreshData();
                setActiveTab("timeline");
              }}
            />
          )}

          {activeTab === "tasks" && (
            <TasksView tasks={tasks} onOpenTask={handleOpenTask} />
          )}

          {activeTab === "task-details" && (
            <TaskDetailsView
              task={selectedTask}
              onBack={() => setActiveTab("tasks")}
              onOpenMeeting={handleOpenMeetingById}
            />
          )}

          {activeTab === "timeline" && (
            <TimelineView
              tasks={tasks}
              projects={projects}
              meetings={meetings}
              onOpenTask={handleOpenTask}
              onOpenMeeting={handleOpenMeeting}
            />
          )}

          {activeTab === "projects" && (
            <ProjectsView
              projects={projects}
              tasks={tasks}
              meetings={meetings}
              onOpenTask={handleOpenTask}
              onOpenMeeting={handleOpenMeeting}
            />
          )}

          {activeTab === "knowledge-graph" && (
            <KnowledgeGraphView
              nodes={graphData.nodes}
              edges={graphData.edges}
              onOpenTask={handleOpenTaskById}
              onOpenMeeting={handleOpenMeetingById}
            />
          )}

          {activeTab === "team" && (
            <TeamManagementView
              projectId={activeProject?.project_id || "PRJ-USER"}
              projectName={activeProject?.project_name || "My Active AI Project"}
            />
          )}

          {activeTab === "settings" && <SettingsView />}
        </main>
      </div>

      {/* Upload Meeting Modal Overlay */}
      <MeetingUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUploadSuccess={(meetingId) => {
          setIsUploadModalOpen(false);
          handleUploadSuccess(meetingId);
        }}
      />
    </div>
  );
}

export default App;
