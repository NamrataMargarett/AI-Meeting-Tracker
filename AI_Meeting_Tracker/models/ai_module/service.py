"""
Service Layer for AI Meeting Action Tracker.

Provides a clean, unified API service layer for backend consumption,
REST framework integration, and Knowledge Graph / Analytics queries.

Methods:
- process_meeting(meeting_id, transcript, metadata)
- process_audio_meeting(meeting_id, audio_path_or_bytes, speaker, reference_date, metadata)
- process_transcript_chunk(meeting_id, speaker, timestamp, text, segment_id)
- finalize_meeting(meeting_id)
- commit_meeting_extractions(meeting_id, confirmed_tasks)
- get_all_meetings()
- get_meeting(meeting_id)
- get_meeting_analysis(meeting_id)
- get_current_tasks()
- get_task(task_id)
- get_task_history(task_id)
- get_task_evidence(task_id)
- get_dependencies()
- get_risks()
- get_contradictions()
- get_manager_summary()
- get_knowledge_graph(project_id)
"""

from __future__ import annotations
import logging
from typing import Any, Dict, List, Optional

from ai_module.pipeline import (
    MeetingIntelligenceEngine,
    _GLOBAL_ENGINE,
)
from ai_module.extraction.task_extractor import map_to_contract_status
from ai_module.risk.dependency_analyzer import build_dependency_graph
from ai_module.risk.risk_analyzer import analyze_dependency_risk
from ai_module.state_reconstruction.state_reconstructor import (
    format_evidence_timeline,
    detect_state_contradictions_rich,
)

logger = logging.getLogger("ai_meeting_action_tracker.service")


class MeetingTrackerService:
    """Service facade exposing clean AI/ML operations to backend applications and API routers."""

    def __init__(self, engine: Optional[MeetingIntelligenceEngine] = None):
        self.engine = engine or _GLOBAL_ENGINE

    def process_meeting(
        self,
        meeting_id: str,
        transcript: List[Dict[str, Any]],
        reference_date: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Process a complete meeting transcript."""
        if not meeting_id or not meeting_id.strip():
            return {
                "status": "error",
                "error_code": "INVALID_MEETING_ID",
                "message": "Meeting ID cannot be empty."
            }

        if not transcript or not isinstance(transcript, list):
            return {
                "status": "error",
                "error_code": "INVALID_TRANSCRIPT",
                "message": "Transcript text is empty or invalid format."
            }

        try:
            logger.info("Processing meeting %s with %d segments", meeting_id, len(transcript))
            return self.engine.process_meeting(
                meeting_id=meeting_id,
                transcript=transcript,
                reference_date=reference_date,
                metadata=metadata,
            )
        except Exception as exc:
            logger.error("Error processing meeting %s: %s", meeting_id, exc, exc_info=True)
            return {
                "status": "error",
                "error_code": "PROCESSING_ERROR",
                "message": str(exc),
            }

    def process_audio_meeting(
        self,
        meeting_id: str,
        audio_path_or_bytes: Any,
        speaker: str = "Speaker",
        reference_date: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Process a meeting directly from an audio file, video file, or transcript file."""
        if not meeting_id or not meeting_id.strip():
            return {
                "status": "error",
                "error_code": "INVALID_MEETING_ID",
                "message": "Meeting ID cannot be empty."
            }

        try:
            return self.engine.process_audio_meeting(
                meeting_id=meeting_id,
                audio_path_or_bytes=audio_path_or_bytes,
                speaker=speaker,
                reference_date=reference_date,
                metadata=metadata,
            )
        except Exception as exc:
            logger.error("Error processing media meeting %s: %s", meeting_id, exc, exc_info=True)
            return {
                "status": "error",
                "error_code": getattr(exc, "error_code", "MEDIA_PROCESSING_ERROR"),
                "message": str(exc),
            }

    def process_transcript_chunk(
        self,
        meeting_id: str,
        speaker: str,
        timestamp: str,
        text: str,
        segment_id: Optional[str] = None,
        reference_date: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Incrementally stream one chunk during a live meeting."""
        if not text or not text.strip():
            return {
                "status": "error",
                "error_code": "EMPTY_CHUNK",
                "message": "Transcript chunk text cannot be empty."
            }

        return self.engine.process_transcript_chunk(
            meeting_id=meeting_id,
            speaker=speaker,
            timestamp=timestamp,
            text=text,
            segment_id=segment_id,
            reference_date=reference_date,
        )

    def finalize_meeting(
        self,
        meeting_id: str,
        reference_date: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Finalize a meeting once streaming ends."""
        return self.engine.finalize_meeting(
            meeting_id=meeting_id,
            reference_date=reference_date,
        )

    def commit_meeting_extractions(
        self,
        meeting_id: str,
        confirmed_tasks: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        """Persist human confirmations into persistent TaskMemory and MeetingMemory."""
        return self.engine.commit_meeting_extractions(
            meeting_id=meeting_id,
            confirmed_tasks=confirmed_tasks,
        )

    def get_all_meetings(self) -> List[Dict[str, Any]]:
        """Retrieve all meetings formatted according to frontend Meeting contract."""
        raw_meetings = self.engine.meeting_memory.get_all_meetings()
        formatted = []
        for m in raw_meetings:
            m_id = m.get("meeting_id", "MTG-001")
            raw_transcript = m.get("transcript", [])
            transcript_str = ""
            if isinstance(raw_transcript, list):
                transcript_str = "\n".join(
                    f"[{seg.get('timestamp', '00:00')}] {seg.get('speaker', 'Speaker')}: {seg.get('text', '')}"
                    for seg in raw_transcript
                )
            elif isinstance(raw_transcript, str):
                transcript_str = raw_transcript

            decisions = [
                d.get("description") if isinstance(d, dict) else str(d)
                for d in m.get("extracted_decisions", [])
            ]

            tasks_count = len(m.get("extracted_tasks", []))

            formatted.append({
                "meeting_id": m_id,
                "project_id": "PRJ-USER",
                "meeting_title": m.get("meeting_title") or f"Meeting {m_id}",
                "meeting_date": m.get("reference_date", "2026-09-17"),
                "duration_minutes": max(15, len(raw_transcript) * 2),
                "transcript": transcript_str,
                "processing_status": m.get("processing_status", "Completed"),
                "summary": f"Meeting {m_id} processed with {len(raw_transcript)} segments and {tasks_count} action items extracted.",
                "decisions": decisions,
                "extracted_tasks_count": tasks_count,
            })
        return formatted

    def get_meeting(self, meeting_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve single meeting by meeting_id."""
        meetings = self.get_all_meetings()
        return next((m for m in meetings if m["meeting_id"] == meeting_id), None)

    def get_meeting_analysis(self, meeting_id: str) -> Dict[str, Any]:
        """Retrieve review payload for a specific meeting (MeetingAnalysis shape)."""
        if meeting_id in self.engine._active_meeting_analyses:
            return self.engine._active_meeting_analyses[meeting_id]

        # Retrieve from meeting memory if persisted
        m = self.engine.meeting_memory.get_meeting(meeting_id)
        if m:
            extracted_tasks = m.get("extracted_tasks", [])
            return {
                "meeting_id": meeting_id,
                "meeting_title": m.get("meeting_title", f"Meeting {meeting_id}"),
                "meeting_date": m.get("reference_date", "2026-09-17"),
                "participants": m.get("participants", ["Not identified"]),
                "extracted_tasks": extracted_tasks,
                "decisions": [d.get("description") if isinstance(d, dict) else str(d) for d in m.get("extracted_decisions", [])],
                "progress_updates": [],
                "blockers": [],
                "dependencies": [f"{dep.get('source_task_id')} depends on {dep.get('target_task_id')}" for dep in m.get("dependencies", [])],
                "status": m.get("status", "Pending Review"),
            }

        # Fallback empty payload
        return {
            "meeting_id": meeting_id,
            "meeting_title": f"Meeting {meeting_id}",
            "meeting_date": "2026-09-17",
            "participants": ["Not identified"],
            "extracted_tasks": [],
            "decisions": [],
            "progress_updates": [],
            "blockers": [],
            "dependencies": [],
            "status": "Pending Review",
        }

    def get_current_tasks(self) -> List[Dict[str, Any]]:
        """Retrieve all current canonical tasks across all meetings adhering to Task contract."""
        tasks = self.engine.task_memory.get_all_tasks()
        graph = build_dependency_graph(tasks)
        risk_map = analyze_dependency_risk(tasks, graph)

        results = []
        for t in tasks:
            tid = t["task_id"]
            r_info = risk_map.get(tid, {})
            desc = t.get("canonical_description") or t.get("description") or t.get("task_name") or "Task"
            owner = t.get("owner") or "Not identified"
            deadline = t.get("current_deadline") or t.get("deadline") or "Not specified"
            status_val = map_to_contract_status(t.get("current_state") or t.get("state") or t.get("status") or "Assigned")

            results.append({
                "task_id": tid,
                "project_id": t.get("project_id", "PRJ-USER"),
                "task_name": desc,
                "description": desc,
                "aliases": t.get("aliases", []),
                "owner": owner,
                "deadline": deadline,
                "status": status_val,
                "current_state": (t.get("current_state") or t.get("state") or "ASSIGNED").upper().replace(" ", "_"),
                "progress": t.get("progress"),
                "meeting_id": t.get("last_updated_meeting") or t.get("created_meeting_id") or "MTG-INIT",
                "meeting_date": t.get("meeting_date") or "2026-09-17",
                "meeting_title": t.get("meeting_title", "Sprint Sync"),
                "risk_level": r_info.get("risk_level", "LOW"),
                "risk_reasons": r_info.get("risk_reasons", []),
                "dependency_blocked": r_info.get("dependency_blocked", False),
                "blocking_parents": r_info.get("blocking_parents", []),
                "overdue": r_info.get("overdue", False),
                "at_risk": r_info.get("at_risk", False),
                "dependencies": t.get("dependencies", []) or t.get("depends_on", []),
                "repeated_unresolved_task": t.get("repeated_unresolved_task", False),
            })
        return results

    def get_task(self, task_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve full details for a single task."""
        t = self.engine.task_memory.get_task(task_id)
        if not t:
            return None
        desc = t.get("canonical_description") or t.get("description") or "Task"
        owner = t.get("owner") or "Not identified"
        deadline = t.get("current_deadline") or t.get("deadline") or "Not specified"
        status_val = map_to_contract_status(t.get("current_state") or t.get("state") or "Assigned")

        return {
            **t,
            "task_id": t["task_id"],
            "project_id": t.get("project_id", "PRJ-USER"),
            "task_name": desc,
            "owner": owner,
            "deadline": deadline,
            "status": status_val,
        }

    def get_task_history(self, task_id: str) -> List[Dict[str, Any]]:
        """Retrieve state history and evidence timeline formatted for TaskHistoryEntry contract."""
        t = self.engine.task_memory.get_task(task_id)
        if not t:
            return []

        history = t.get("state_history") or t.get("history") or []
        entries = []
        prev_st = None

        for idx, entry in enumerate(history):
            raw_new = entry.get("state") or "Assigned"
            new_st = map_to_contract_status(raw_new)
            prev_contract = map_to_contract_status(prev_st) if prev_st else None
            m_id = entry.get("meeting_id") or "MTG-001"
            m_date = entry.get("meeting_date") or "2026-09-17"
            quote = entry.get("evidence") or entry.get("text") or "Task status updated from meeting dialogue."

            entries.append({
                "history_id": f"HIS-{task_id}-{idx+1}",
                "task_id": task_id,
                "task_name": t.get("canonical_description") or t.get("description", "Task"),
                "meeting_id": m_id,
                "meeting_date": m_date,
                "previous_status": prev_contract,
                "new_status": new_st,
                "update_description": quote,
                "update_summary": quote,
                "updated_by": entry.get("speaker") or "Multi-Agent AI Extractor",
            })
            prev_st = raw_new

        return entries

    def get_task_evidence(self, task_id: str) -> List[Dict[str, Any]]:
        """Retrieve raw evidence records backing a task."""
        return self.engine.task_memory.get_task_evidence(task_id)

    def get_dependencies(self) -> Dict[str, Any]:
        """Retrieve global dependency graph and direct relationships."""
        tasks = self.engine.task_memory.get_all_tasks()
        graph = build_dependency_graph(tasks)
        links = []
        for src, deps in graph.items():
            for target in deps:
                links.append({"source": src, "target": target, "relationship": "depends_on"})
        return {"graph": graph, "dependencies": links}

    def get_risks(self, current_date: Optional[str] = None) -> List[Dict[str, Any]]:
        """Retrieve calculated risks for all active tasks."""
        tasks = self.engine.task_memory.get_all_tasks()
        graph = build_dependency_graph(tasks)
        risk_map = analyze_dependency_risk(tasks, graph, current_date=current_date)
        return [
            {
                "task_id": tid,
                "risk_level": r["risk_level"],
                "risk_reasons": r["risk_reasons"],
                "dependency_blocked": r["dependency_blocked"],
                "overdue": r["overdue"],
                "at_risk": r["at_risk"],
            }
            for tid, r in risk_map.items()
        ]

    def get_contradictions(self) -> List[Dict[str, Any]]:
        """Retrieve detected cross-meeting state contradictions requiring human review."""
        tasks = self.engine.task_memory.get_all_tasks()
        contradictions = []
        for t in tasks:
            updates = t.get("state_history") or t.get("history") or []
            if len(updates) > 1:
                contradictions.extend(detect_state_contradictions_rich(t["task_id"], updates))
        return contradictions

    def get_manager_summary(self) -> Dict[str, Any]:
        """Executive-level summary of tasks, blockers, stagnations, and high risks."""
        tasks = self.get_current_tasks()
        risks = self.get_risks()
        contradictions = self.get_contradictions()

        high_risk_tasks = [t for t in tasks if t.get("risk_level") in ("HIGH", "CRITICAL", "High")]
        blocked_tasks = [t for t in tasks if t.get("status") == "Blocked"]
        stalled_tasks = [t for t in tasks if t.get("repeated_unresolved_task")]

        return {
            "total_tasks": len(tasks),
            "blocked_tasks_count": len(blocked_tasks),
            "high_risk_tasks_count": len(high_risk_tasks),
            "stalled_tasks_count": len(stalled_tasks),
            "contradictions_count": len(contradictions),
            "high_risk_tasks": high_risk_tasks,
            "stalled_tasks": stalled_tasks,
            "contradictions": contradictions,
        }

    def get_knowledge_graph(self, project_id: str = "PRJ-USER") -> Dict[str, Any]:
        """
        Dynamically generate Neo4j-compatible Knowledge Graph payload (nodes & edges)
        representing persistent Projects, Meetings, Tasks, Owners, and Dependencies.
        """
        nodes: List[Dict[str, Any]] = []
        edges: List[Dict[str, Any]] = []

        # 1. Project Root Node
        prj_node_id = f"prj-{project_id}"
        nodes.append({
            "id": prj_node_id,
            "label": "My Active AI Project",
            "type": "project",
            "details": "Active Project Workspace",
            "x": 400,
            "y": 80,
        })

        # 2. Meetings Nodes & Edges
        meetings = self.get_all_meetings()
        meeting_node_ids = set()
        for idx, m in enumerate(meetings):
            m_id = m["meeting_id"]
            node_id = f"mtg-{m_id}"
            meeting_node_ids.add(node_id)
            nodes.append({
                "id": node_id,
                "label": f"{m_id}: {m.get('meeting_title', 'Meeting')[:22]}",
                "type": "meeting",
                "details": f"Date: {m.get('meeting_date', '')} | Tasks: {m.get('extracted_tasks_count', 0)}",
                "x": 200 + idx * 220,
                "y": 200,
            })
            edges.append({
                "id": f"e-prj-mtg-{m_id}",
                "source": prj_node_id,
                "target": node_id,
                "label": "HAS_MEETING",
            })

        # 3. Tasks Nodes, Edges, & Owners
        tasks = self.get_current_tasks()
        owner_nodes_map: Dict[str, str] = {}

        for idx, t in enumerate(tasks):
            tid = t["task_id"]
            tsk_node_id = f"tsk-{tid}"
            status = t.get("status", "Assigned")

            nodes.append({
                "id": tsk_node_id,
                "label": f"{tid}: {t['task_name'][:24]}",
                "type": "task",
                "status": status,
                "details": f"Owner: {t['owner']} | Deadline: {t['deadline']}",
                "x": 150 + (idx % 4) * 200,
                "y": 360 + (idx // 4) * 120,
            })

            # Edge from meeting where task was identified
            m_id = t.get("meeting_id")
            if m_id:
                mtg_target = f"mtg-{m_id}"
                if mtg_target in meeting_node_ids:
                    edges.append({
                        "id": f"e-mtg-tsk-{m_id}-{tid}",
                        "source": mtg_target,
                        "target": tsk_node_id,
                        "label": "COMPLETED" if status == "Completed" else "IDENTIFIED",
                    })

            # Owner Node & Edge
            owner_name = t.get("owner")
            if owner_name and owner_name not in ("Not identified", "Unknown"):
                clean_owner_id = f"own-{owner_name.lower().replace(' ', '_')}"
                if clean_owner_id not in owner_nodes_map:
                    owner_nodes_map[clean_owner_id] = owner_name
                    nodes.append({
                        "id": clean_owner_id,
                        "label": owner_name,
                        "type": "owner",
                        "details": f"Task Contributor: {owner_name}",
                        "x": 100 + len(owner_nodes_map) * 180,
                        "y": 520,
                    })

                edges.append({
                    "id": f"e-tsk-own-{tid}-{clean_owner_id}",
                    "source": tsk_node_id,
                    "target": clean_owner_id,
                    "label": "ASSIGNED_TO",
                })

            # Dependencies edges
            for dep_id in t.get("dependencies", []):
                dep_node_id = f"tsk-{dep_id}"
                edges.append({
                    "id": f"e-dep-{tid}-{dep_id}",
                    "source": tsk_node_id,
                    "target": dep_node_id,
                    "label": "BLOCKED_BY" if status == "Blocked" else "DEPENDS_ON",
                })

        return {"nodes": nodes, "edges": edges}

    def sync_knowledge_graph_to_neo4j(self, project_id: str = "PRJ-USER") -> Dict[str, Any]:
        """Sync or export current Knowledge Graph nodes & edges to Neo4j / Cypher."""
        from ai_module.memory.neo4j_connector import Neo4jKnowledgeGraphConnector
        graph = self.get_knowledge_graph(project_id=project_id)
        connector = Neo4jKnowledgeGraphConnector()
        return connector.sync_to_neo4j(graph)

