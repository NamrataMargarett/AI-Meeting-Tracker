import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Network,
  Sparkles,
  Info,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  CheckSquare,
  Video,
  User,
  FolderKanban,
  ChevronRight,
  Filter,
} from "lucide-react";
import { Card } from "../ui/Card";
import { StatusBadge } from "../ui/Badge";
import { GraphNode, GraphEdge } from "../../lib/types";

interface KnowledgeGraphViewProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  onOpenTask?: (taskId: string) => void;
  onOpenMeeting?: (meetingId: string) => void;
}

export const KnowledgeGraphView: React.FC<KnowledgeGraphViewProps> = ({
  nodes,
  edges,
  onOpenTask,
  onOpenMeeting,
}) => {
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(nodes[0] || null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [nodeTypeFilter, setNodeTypeFilter] = useState<string>("all");

  const filteredNodes = nodes.filter(
    (n) => nodeTypeFilter === "all" || n.type === nodeTypeFilter
  );

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.15, 1.6));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.15, 0.7));
  const handleResetZoom = () => setZoomLevel(1);

  // Helper to render node visual based on type
  const getNodeColor = (node: GraphNode) => {
    switch (node.type) {
      case "project":
        return { bg: "#4c1d95", border: "#a855f7", text: "#f3e8ff", stroke: "#c084fc" };
      case "meeting":
        return { bg: "#083344", border: "#06b6d4", text: "#cffafe", stroke: "#38bdf8" };
      case "task":
        if (node.status === "Completed")
          return { bg: "#064e3b", border: "#10b981", text: "#ecfdf5", stroke: "#34d399" };
        if (node.status === "Blocked")
          return { bg: "#4c0519", border: "#f43f5e", text: "#ffe4e6", stroke: "#fb7185" };
        return { bg: "#1e1b4b", border: "#6366f1", text: "#e0e7ff", stroke: "#818cf8" };
      case "owner":
        return { bg: "#14532d", border: "#22c55e", text: "#dcfce7", stroke: "#4ade80" };
      default:
        return { bg: "#1e293b", border: "#64748b", text: "#f8fafc", stroke: "#94a3b8" };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 text-[10px] font-mono border border-cyan-800 mb-1">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            Neo4j Knowledge Graph Memory Concept
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Network className="w-6 h-6 text-cyan-400" />
            Knowledge Graph Visualizer
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Explore long-term memory relationships between Projects, Meetings, Tasks, Owners, and Dependencies.
          </p>
        </div>

        {/* Filter Controls & Legend */}
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={nodeTypeFilter}
            onChange={(e) => setNodeTypeFilter(e.target.value)}
            className="h-9 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 focus:outline-none"
          >
            <option value="all">Show All Node Types</option>
            <option value="project">Projects Only</option>
            <option value="meeting">Meetings Only</option>
            <option value="task">Tasks Only</option>
            <option value="owner">Owners Only</option>
          </select>
        </div>
      </div>

      {/* Main Canvas & Inspector Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Canvas Visualizer Area */}
        <Card className="lg:col-span-3 relative h-[520px] overflow-hidden p-0 border border-slate-800 bg-[#070a12] flex flex-col justify-between">
          {/* Zoom / Reset Floating Bar */}
          <div className="absolute top-4 left-4 z-20 flex items-center gap-1.5 p-1.5 rounded-xl bg-slate-900/90 border border-slate-800 backdrop-blur-md">
            <button
              onClick={handleZoomIn}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomOut}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetZoom}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 transition-colors"
              title="Reset View"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-mono text-slate-400 px-2 border-l border-slate-800">
              {Math.round(zoomLevel * 100)}%
            </span>
          </div>

          {/* Graph Legend Overlay */}
          <div className="absolute top-4 right-4 z-20 hidden sm:flex items-center gap-3 p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-[10px] text-slate-300 backdrop-blur-md">
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
              <span>Project</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              <span>Meeting</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              <span>Task</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span>Owner</span>
            </div>
          </div>

          {/* Interactive SVG Canvas or Empty State Overlay */}
          {nodes.length > 0 ? (
            <div className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing overflow-auto">
              <svg
                width="900"
                height="500"
                viewBox="0 0 900 600"
                style={{ transform: `scale(${zoomLevel})`, transformOrigin: "center center" }}
                className="transition-transform duration-200"
              >
                <defs>
                  <marker
                    id="arrow"
                    viewBox="0 0 10 10"
                    refX="16"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#475569" />
                  </marker>
                </defs>

                {/* Render Edges */}
                {edges.map((edge) => {
                  const sourceNode = nodes.find((n) => n.id === edge.source);
                  const targetNode = nodes.find((n) => n.id === edge.target);

                  if (!sourceNode || !targetNode) return null;

                  const sx = sourceNode.x || 400;
                  const sy = sourceNode.y || 300;
                  const tx = targetNode.x || 400;
                  const ty = targetNode.y || 300;

                  const midX = (sx + tx) / 2;
                  const midY = (sy + ty) / 2;

                  return (
                    <g key={edge.id}>
                      <line
                        x1={sx}
                        y1={sy}
                        x2={tx}
                        y2={ty}
                        stroke="#334155"
                        strokeWidth="1.5"
                        strokeDasharray="4 2"
                        markerEnd="url(#arrow)"
                      />
                      <rect
                        x={midX - 35}
                        y={midY - 8}
                        width="70"
                        height="16"
                        rx="4"
                        fill="#0f172a"
                        stroke="#1e293b"
                      />
                      <text
                        x={midX}
                        y={midY + 3}
                        fill="#94a3b8"
                        fontSize="9"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {edge.label}
                      </text>
                    </g>
                  );
                })}

                {/* Render Nodes */}
                {filteredNodes.map((node) => {
                  const color = getNodeColor(node);
                  const isSelected = selectedNode?.id === node.id;
                  const nx = node.x || 400;
                  const ny = node.y || 300;

                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedNode(node)}
                      className="cursor-pointer transition-transform hover:scale-105"
                    >
                      {/* Glowing highlight ring if selected */}
                      {isSelected && (
                        <circle
                          cx={nx}
                          cy={ny}
                          r="32"
                          fill="none"
                          stroke={color.stroke}
                          strokeWidth="2.5"
                          className="animate-pulse"
                        />
                      )}

                      {/* Node Shape */}
                      <circle
                        cx={nx}
                        cy={ny}
                        r="22"
                        fill={color.bg}
                        stroke={color.border}
                        strokeWidth="2"
                      />

                      {/* Node Icon inside */}
                      <text
                        x={nx}
                        y={ny + 4}
                        fill={color.text}
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {node.type === "project"
                          ? "PRJ"
                          : node.type === "meeting"
                          ? "MTG"
                          : node.type === "task"
                          ? "TSK"
                          : "OWN"}
                      </text>

                      {/* Node Label Text */}
                      <text
                        x={nx}
                        y={ny + 38}
                        fill="#e2e8f0"
                        fontSize="10"
                        fontWeight="500"
                        textAnchor="middle"
                        className="pointer-events-none drop-shadow"
                      >
                        {node.label.length > 20 ? node.label.substring(0, 18) + "..." : node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-cyan-950/80 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.2)]">
                <Network className="w-8 h-8" />
              </div>
              <div className="max-w-md space-y-1">
                <h3 className="text-base font-bold text-slate-100">Knowledge Graph Canvas Empty</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  No memory nodes or entity relationships exist yet for this project. Upload a meeting audio or transcript file to generate Neo4j project memory relationships dynamically.
                </p>
              </div>
            </div>
          )}

          {/* Disclaimer Footer Note */}
          <div className="p-3 bg-slate-900/90 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Visual memory graph dataset (`MOCK_GRAPH_NODES`)</span>
            <span className="text-cyan-400 font-mono">Member 3 Neo4j Graph API pending</span>
          </div>
        </Card>

        {/* Node Inspector Sidebar Panel */}
        <Card className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Info className="w-4 h-4 text-cyan-400" />
              Node Inspector
            </h3>
            <span className="text-[10px] font-mono text-slate-400 uppercase">
              {selectedNode ? selectedNode.type : "Select Node"}
            </span>
          </div>

          {selectedNode ? (
            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <span className="text-[10px] font-mono text-cyan-400 block">{selectedNode.id}</span>
                <h4 className="font-bold text-slate-100 text-sm">{selectedNode.label}</h4>
                {selectedNode.status && <StatusBadge status={selectedNode.status} size="sm" />}
              </div>

              <div className="space-y-2">
                <span className="text-[11px] text-slate-400 font-semibold block">Node Properties</span>
                <p className="text-slate-300 leading-relaxed bg-slate-950/50 p-2.5 rounded-lg border border-slate-800 text-[11px]">
                  {selectedNode.details || "Graph entity stored in temporal vector memory graph."}
                </p>
              </div>

              {/* Connected Edges */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <span className="text-[11px] text-slate-400 font-semibold block">
                  Connected Memory Edges
                </span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {edges
                    .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
                    .map((edge) => (
                      <div
                        key={edge.id}
                        className="p-2 rounded-lg bg-slate-900 border border-slate-800/80 flex items-center justify-between text-[11px]"
                      >
                        <span className="font-mono text-cyan-400">{edge.label}</span>
                        <span className="text-slate-400 truncate max-w-[100px]">
                          {edge.source === selectedNode.id ? edge.target : edge.source}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              {/* Quick Action Navigation */}
              {selectedNode.type === "task" && onOpenTask && (
                <button
                  onClick={() => onOpenTask("TSK-101")}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-medium text-xs flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                >
                  Open Task Details <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center py-12">
              Click any graph node on the canvas to inspect entity properties and dependencies.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
};
