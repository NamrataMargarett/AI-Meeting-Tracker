"""
Multi-Agent Meeting Intelligence Pipeline with Cross-Meeting Entity Resolution,
Temporal State Reconstruction, and Dependency-Aware Risk Assessment.

Supports:
- End-to-end full meeting batch processing
- Real-time incremental streaming of transcript chunks
- Speech-to-Text media processing (video, audio, transcripts)
- Structured backend JSON API output contract and Review Screen payloads
"""

from __future__ import annotations
import json
import logging
import os
from copy import deepcopy
from datetime import datetime
from typing import Any, Dict, List, Optional, Set

from ai_module.extraction.task_extractor import extract_meeting_items, map_to_contract_status
from ai_module.extraction.llm_extractor import extract_meeting_intelligence
from ai_module.entity_resolution.semantic_matcher import (
    find_best_semantic_match,
    resolve_task_identity,
    get_embedding,
)
from ai_module.risk.dependency_extractor import (
    extract_dependency_statement,
    link_dependency_semantically,
)
from ai_module.risk.dependency_analyzer import (
    build_dependency_graph,
    get_downstream_tasks,
)
from ai_module.risk.risk_analyzer import analyze_dependency_risk
from ai_module.state_reconstruction.state_reconstructor import (
    reconstruct_task_state,
    detect_contradictions,
    detect_state_contradictions_rich,
    format_evidence_timeline,
)
from ai_module.memory.task_memory import TaskMemory
from ai_module.memory.meeting_memory import MeetingMemory

# Configure structured logging
logger = logging.getLogger("ai_meeting_action_tracker")
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter(
        "[%(asctime)s] [%(levelname)s] [%(name)s]: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)


class MeetingIntelligenceEngine:
    """
    Core orchestrator managing persistent cross-meeting intelligence.
    Preserves task identity, state history, dependencies, and risk across meetings.
    Supports real-time incremental transcript chunk streaming and batch processing.
    """

    def __init__(
        self,
        task_memory: Optional[TaskMemory] = None,
        meeting_memory: Optional[MeetingMemory] = None,
        use_persistence: bool = False,
        data_dir: Optional[str] = None,
    ):
        if task_memory:
            self.task_memory = task_memory
        elif use_persistence:
            t_path = os.path.join(data_dir or ".", "tasks_memory.json")
            self.task_memory = TaskMemory(file_path=t_path)
        else:
            self.task_memory = TaskMemory()

        if meeting_memory:
            self.meeting_memory = meeting_memory
        elif use_persistence:
            m_path = os.path.join(data_dir or ".", "meetings_memory.json")
            self.meeting_memory = MeetingMemory(file_path=m_path)
        else:
            self.meeting_memory = MeetingMemory()

        self._active_chunks: Dict[str, List[Dict[str, Any]]] = {}
        self._active_metadata: Dict[str, Dict[str, Any]] = {}
        self._processed_chunk_signatures: Dict[str, Set[str]] = {}
        self._active_decisions: Dict[str, List[Dict[str, Any]]] = {}
        self._active_blockers: Dict[str, List[str]] = {}
        self._active_progress: Dict[str, List[str]] = {}
        self._active_meeting_extractions: Dict[str, List[Dict[str, Any]]] = {}
        self._active_meeting_analyses: Dict[str, Dict[str, Any]] = {}

    def process_transcript_chunk(
        self,
        meeting_id: str,
        speaker: str,
        timestamp: str,
        text: str,
        segment_id: Optional[str] = None,
        reference_date: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Incrementally process a single transcript chunk in real time.
        Does NOT rebuild historical memory from scratch.
        Prevents duplicate chunk reprocessing.
        """
        if not meeting_id:
            return {
                "status": "error",
                "error_code": "MISSING_MEETING_ID",
                "message": "meeting_id is required."
            }

        if not text or not text.strip():
            return {
                "status": "error",
                "error_code": "INVALID_TRANSCRIPT",
                "message": "Transcript text is empty."
            }

        ref_date = reference_date or self._active_metadata.get(meeting_id, {}).get("reference_date", "2026-09-17")
        seg_id = segment_id or f"chunk-{len(self._active_chunks.get(meeting_id, [])) + 1:03d}"

        # Deduplication check — content-based: same speaker + timestamp + text = duplicate
        chunk_sig = f"{speaker}:{timestamp}:{text.strip()}"
        seen_set = self._processed_chunk_signatures.setdefault(meeting_id, set())
        if chunk_sig in seen_set:
            logger.info("Skipping duplicate transcript chunk for meeting %s (sig: %s)", meeting_id, chunk_sig[:80])
            return {
                "status": "success",
                "meeting_id": meeting_id,
                "segment_id": seg_id,
                "message": "Duplicate chunk ignored",
                "extracted_tasks": [],
                "extracted_decisions": [],
                "detected_dependency": None,
                "duplicate": True,
            }
        seen_set.add(chunk_sig)

        chunk = {
            "segment_id": seg_id,
            "speaker": speaker or "Unknown",
            "timestamp": timestamp or "00:00:00",
            "text": text.strip(),
        }

        self._active_chunks.setdefault(meeting_id, []).append(chunk)

        # Extract items from this single chunk
        extracted = extract_meeting_intelligence([chunk], meeting_id=meeting_id, reference_date=ref_date)
        extracted_tasks = extracted["tasks"]
        extracted_decisions = extracted["decisions"]

        # Track decisions, blockers, progress for review payload
        self._active_decisions.setdefault(meeting_id, []).extend(extracted_decisions)
        self._active_blockers.setdefault(meeting_id, []).extend(extracted.get("blockers", []))
        self._active_progress.setdefault(meeting_id, []).extend(extracted.get("progress_updates", []))

        resolved_tasks = []
        existing_tasks = self.task_memory.get_all_tasks()

        for item in extracted_tasks:
            # Match against persistent cross-meeting task memory
            match = resolve_task_identity(item, existing_tasks, threshold=0.50)
            matched_id = match["matched_existing_task_id"]

            if matched_id:
                # Update existing canonical task in persistent memory
                self.task_memory.add_task_update(
                    task_id=matched_id,
                    task=item,
                    meeting_id=meeting_id,
                    meeting_date=ref_date,
                    evidence_text=text,
                    speaker=speaker,
                    timestamp=timestamp,
                )
                item["task_id"] = matched_id
                item["matched_existing_task_id"] = matched_id
                item["match_confidence"] = match["match_confidence"]
                item["match_reason"] = match["match_reason"]
                item["confidence_score"] = int(round(match["match_confidence"] * 100))
                # Flag review if ambiguous (50-75%) or explicitly flagged
                if match.get("requires_review") or match["match_confidence"] < 0.75:
                    item["needs_review"] = True
            else:
                # Register new task in persistent memory
                new_id = self.task_memory.add_new_task(item)
                item["task_id"] = new_id
                item["matched_existing_task_id"] = None
                item["match_confidence"] = match["match_confidence"]
                item["match_reason"] = match["match_reason"]

            resolved_tasks.append(item)
            self._active_meeting_extractions.setdefault(meeting_id, []).append(item)

        # Check for dependency statements in this chunk
        dep_statement = extract_dependency_statement(text)
        linked_dep = None
        if dep_statement:
            all_known = self.task_memory.get_all_tasks()
            linked_dep = link_dependency_semantically(dep_statement, all_known, threshold=0.50)
            if linked_dep.get("task_id") and linked_dep.get("depends_on"):
                t = self.task_memory.get_task(linked_dep["task_id"])
                if t:
                    self.task_memory.add_task_update(
                        task_id=linked_dep["task_id"],
                        task={"depends_on": [linked_dep["depends_on"]]},
                        meeting_id=meeting_id,
                        meeting_date=ref_date,
                        evidence_text=text,
                        speaker=speaker,
                        timestamp=timestamp,
                    )

        return {
            "status": "success",
            "meeting_id": meeting_id,
            "segment_id": seg_id,
            "extracted_tasks": resolved_tasks,
            "extracted_decisions": extracted_decisions,
            "detected_dependency": linked_dep,
        }

    def finalize_meeting(
        self,
        meeting_id: str,
        reference_date: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Finalize a meeting after all chunks have been streamed.
        Reconciles global dependency graphs, contradictions, risk, and timeline.
        Returns both the structured backend JSON contract and frontend MeetingAnalysis shape.
        """
        chunks = self._active_chunks.get(meeting_id, [])
        meta = self._active_metadata.get(meeting_id, {})
        ref_date = reference_date or meta.get("reference_date", "2026-09-17")
        meeting_title = meta.get("meeting_title", f"Meeting {meeting_id}")

        all_tasks = self.task_memory.get_all_tasks()
        all_graph = build_dependency_graph(all_tasks)
        risk_map = analyze_dependency_risk(all_tasks, all_graph, current_date=ref_date)

        # Detect cross-meeting contradictions for tasks discussed in this meeting
        all_contradictions = []
        for task in all_tasks:
            updates = task.get("state_history") or task.get("history") or []
            if len(updates) > 1:
                rich_contras = detect_state_contradictions_rich(task["task_id"], updates)
                all_contradictions.extend(rich_contras)

        # Build backend contract tasks list
        contract_tasks = []
        for task in all_tasks:
            tid = task["task_id"]
            risk_info = risk_map.get(tid, {})

            # Clean evidence list for contract
            evidence_list = []
            for ev in task.get("evidence", []):
                evidence_list.append({
                    "meeting_id": ev.get("meeting_id"),
                    "speaker": ev.get("speaker"),
                    "timestamp": ev.get("timestamp", "00:00:00"),
                    "text": ev.get("text") or ev.get("evidence", ""),
                })

            # Clean state history
            state_history_list = []
            for h in task.get("state_history") or task.get("history") or []:
                state_history_list.append({
                    "state": (h.get("state") or "").upper().replace(" ", "_"),
                    "meeting_id": h.get("meeting_id"),
                    "timestamp": h.get("timestamp", "00:00:00"),
                    "speaker": h.get("speaker", ""),
                })

            progress_val = task.get("progress")
            if progress_val is None and (task.get("current_state") or "").upper() == "COMPLETED":
                progress_val = 100

            contract_tasks.append({
                "task_id": tid,
                "description": task.get("canonical_description") or task.get("description"),
                "aliases": task.get("aliases", []),
                "owner": task.get("owner"),
                "current_state": (task.get("current_state") or task.get("state") or "ASSIGNED").upper().replace(" ", "_"),
                "progress": progress_val,
                "deadline": task.get("current_deadline") or task.get("deadline"),
                "risk_level": risk_info.get("risk_level", "LOW"),
                "risk_reasons": risk_info.get("risk_reasons", []),
                "match_confidence": task.get("confidence", 0.90),
                "evidence": evidence_list,
                "state_history": state_history_list,
                "deadline_history": task.get("deadline_history", []),
                "repeated_unresolved_task": task.get("repeated_unresolved_task", False),
            })

        # Build Frontend Review Tasks (ExtractedTask[]) for this meeting
        review_tasks = []
        meeting_extractions = self._active_meeting_extractions.get(meeting_id, [])

        # If no incremental extractions recorded, extract from whole chunks list
        if not meeting_extractions and chunks:
            extracted_all = extract_meeting_intelligence(chunks, meeting_id=meeting_id, reference_date=ref_date)
            meeting_extractions = extracted_all["tasks"]

        for idx, ext in enumerate(meeting_extractions):
            owner_val = ext.get("owner") or ext.get("identified_owner")
            clean_owner = owner_val if owner_val and owner_val not in ("Not identified", "Unknown") else "Not identified"

            deadline_val = ext.get("deadline") or ext.get("contract_deadline")
            clean_deadline = deadline_val if deadline_val and deadline_val not in ("Not specified", "None") else "Not specified"

            status_str = map_to_contract_status(ext.get("state") or ext.get("proposed_status") or "Assigned")

            conf_score = ext.get("confidence_score")
            if conf_score is None:
                conf_score = int(round(ext.get("confidence", 0.90) * 100))

            needs_rev = ext.get("needs_review")
            if needs_rev is None:
                needs_rev = (conf_score < 75) or ext.get("uncertain", False) or (clean_owner == "Not identified") or (clean_deadline == "Not specified")

            desc_val = ext.get("task_name") or ext.get("description", "Meeting Action Item")
            review_tasks.append({
                "extraction_id": ext.get("extraction_id") or f"EXT-{meeting_id}-{idx+1}",
                "task_name": desc_val,
                "description": desc_val,
                "identified_owner": clean_owner,
                "deadline": clean_deadline,
                "contract_deadline": clean_deadline,
                "proposed_status": status_str,
                "confidence_score": conf_score,
                "needs_review": needs_rev,
                "matched_existing_task_id": ext.get("matched_existing_task_id"),
                "confirmed": ext.get("confirmed", False),
                "meeting_id": meeting_id,
            })

        # Compile decisions, blockers, progress updates, participants
        decisions_list = [d.get("description", "") for d in self._active_decisions.get(meeting_id, []) if d.get("description")]
        blockers_list = list(dict.fromkeys(self._active_blockers.get(meeting_id, [])))
        progress_list = list(dict.fromkeys(self._active_progress.get(meeting_id, [])))

        participants_set = set()
        formatted_transcript_lines = []
        for c in chunks:
            spk = c.get("speaker", "Speaker")
            ts = c.get("timestamp", "00:00")
            txt = c.get("text", "")
            if spk and spk.lower() not in ("unknown", "speaker"):
                participants_set.add(spk)
            formatted_transcript_lines.append(f"[{ts}] {spk}: {txt}")

        participants = sorted(list(participants_set)) if participants_set else ["Not identified"]
        formatted_transcript = "\n".join(formatted_transcript_lines)

        # Store in MeetingMemory
        meeting_record = self.meeting_memory.record_meeting(
            meeting_id=meeting_id,
            reference_date=ref_date,
            participants=participants,
            transcript=chunks,
            extracted_tasks=review_tasks,
            extracted_decisions=self._active_decisions.get(meeting_id, []),
            dependencies=[
                {"source_task_id": k, "target_task_id": dep, "relationship": "depends_on"}
                for k, v in all_graph.items() for dep in v
            ],
            processing_status="completed",
        )

        analysis_payload = {
            "meeting_id": meeting_id,
            "meeting_title": meeting_title,
            "meeting_date": ref_date,
            "processing_status": "completed",
            "participants": participants,
            "extracted_tasks": review_tasks,
            "tasks": contract_tasks,
            "decisions": decisions_list,
            "progress_updates": progress_list,
            "blockers": blockers_list,
            "dependencies": [
                f"{k} depends on {dep}" for k, v in all_graph.items() for dep in v
            ],
            "contradictions": all_contradictions,
            "risks": [
                {
                    "task_id": tid,
                    "risk_level": r.get("risk_level", "LOW"),
                    "risk_reasons": r.get("risk_reasons", []),
                    "dependency_blocked": r.get("dependency_blocked", False),
                    "overdue": r.get("overdue", False),
                    "at_risk": r.get("at_risk", False),
                }
                for tid, r in risk_map.items()
            ],
            "status": "Pending Review",
            "transcript": formatted_transcript,
        }

        self._active_meeting_analyses[meeting_id] = analysis_payload
        return analysis_payload

    def process_meeting(
        self,
        meeting_id: str,
        transcript: List[Dict[str, Any]],
        reference_date: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Process an entire meeting batch and return structured output."""
        if not meeting_id:
            return {"status": "error", "error_code": "MISSING_MEETING_ID", "message": "meeting_id required."}

        if not transcript:
            return {"status": "error", "error_code": "INVALID_TRANSCRIPT", "message": "Transcript is empty."}

        ref_date = reference_date or (metadata or {}).get("reference_date", "2026-09-17")
        self._active_metadata[meeting_id] = {"reference_date": ref_date, **(metadata or {})}

        # Clear any prior state for this meeting to ensure idempotent reprocessing
        self._active_chunks[meeting_id] = []
        self._processed_chunk_signatures[meeting_id] = set()
        self._active_decisions[meeting_id] = []
        self._active_blockers[meeting_id] = []
        self._active_progress[meeting_id] = []
        self._active_meeting_extractions[meeting_id] = []

        # Stream chunks through the incremental processor
        for seg in transcript:
            self.process_transcript_chunk(
                meeting_id=meeting_id,
                speaker=seg.get("speaker", "Unknown"),
                timestamp=seg.get("timestamp") or seg.get("start_time", "00:00:00"),
                text=seg.get("text", ""),
                segment_id=seg.get("segment_id"),
                reference_date=ref_date,
            )

        return self.finalize_meeting(meeting_id=meeting_id, reference_date=ref_date)

    def process_audio_meeting(
        self,
        meeting_id: str,
        audio_path_or_bytes: str | Any,
        speaker: str = "Speaker",
        reference_date: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Process a meeting provided as an audio/video/transcript file."""
        from ai_module.audio_adapter import SpeechToTextAdapter
        adapter = SpeechToTextAdapter()
        transcript = adapter.transcribe_audio(
            audio_path_or_bytes=audio_path_or_bytes,
            speaker=speaker,
            meeting_id=meeting_id,
            reference_date=reference_date,
        )
        return self.process_meeting(
            meeting_id=meeting_id,
            transcript=transcript,
            reference_date=reference_date,
            metadata=metadata,
        )

    def commit_meeting_extractions(
        self,
        meeting_id: str,
        confirmed_tasks: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        """
        Persist human review confirmations into canonical TaskMemory and MeetingMemory.
        Updates task identities, state transitions, deadlines, and owners.
        """
        tasks_to_commit = confirmed_tasks or self._active_meeting_extractions.get(meeting_id, [])
        committed_ids = []

        ref_date = self._active_metadata.get(meeting_id, {}).get("reference_date", datetime.now().strftime("%Y-%m-%d"))

        for ext in tasks_to_commit:
            task_desc = ext.get("task_name") or ext.get("description", "Confirmed Task")
            owner = ext.get("identified_owner") or ext.get("owner")
            if owner in ("Not identified", "Unknown", None):
                owner = None
            deadline = ext.get("deadline") or ext.get("contract_deadline")
            if deadline in ("Not specified", "None", None):
                deadline = None
            status = ext.get("proposed_status") or ext.get("state") or "Assigned"

            matched_id = ext.get("matched_existing_task_id")
            existing_task = self.task_memory.get_task(matched_id) if matched_id else None

            if existing_task:
                # Add state transition and update canonical entity
                self.task_memory.add_task_update(
                    task_id=matched_id,
                    task={
                        "description": task_desc,
                        "owner": owner or existing_task.get("owner"),
                        "deadline": deadline or existing_task.get("current_deadline"),
                        "state": status,
                    },
                    meeting_id=meeting_id,
                    meeting_date=ref_date,
                    evidence_text=f"Human confirmed extraction from meeting {meeting_id}: {task_desc}",
                    speaker="Reviewer",
                )
                committed_ids.append(matched_id)
            else:
                # Create as new canonical task entity
                new_id = self.task_memory.add_new_task({
                    "description": task_desc,
                    "owner": owner,
                    "deadline": deadline,
                    "state": status,
                    "meeting_id": meeting_id,
                    "evidence_text": f"Human confirmed task from meeting {meeting_id}: {task_desc}",
                })
                committed_ids.append(new_id)

        # Update meeting record status to Completed & Confirmed
        meeting_rec = self.meeting_memory.get_meeting(meeting_id)
        if meeting_rec:
            meeting_rec["processing_status"] = "Completed"
            meeting_rec["status"] = "Confirmed"
            self.meeting_memory.repository.save(meeting_rec)

        # Update analysis cached object
        if meeting_id in self._active_meeting_analyses:
            self._active_meeting_analyses[meeting_id]["status"] = "Confirmed"

        return {
            "status": "success",
            "success": True,
            "message": f"Successfully confirmed {len(committed_ids)} tasks for meeting {meeting_id} and committed to persistent memory.",
            "meeting_id": meeting_id,
            "committed_task_ids": committed_ids,
        }


# Global singleton engine for shared memory
_GLOBAL_ENGINE = MeetingIntelligenceEngine(use_persistence=True)


def run_pipeline(
    transcript: list[dict[str, str]],
    meeting_id: str,
    reference_date: str,
    existing_tasks: list[dict] | None = None,
) -> dict[str, Any]:
    """Run pipeline. Maintains exact backward-compatible signature and output shape."""
    extracted = extract_meeting_items(
        transcript,
        meeting_id,
        reference_date
    )
    tasks = extracted["tasks"]
    decisions = extracted["decisions"]

    for task in tasks:
        if task["state"]:
            task["state"] = task["state"].capitalize()
        task["depends_on"] = []

    if existing_tasks:
        for task in tasks:
            match = find_best_semantic_match(
                task,
                existing_tasks,
                threshold=0.50
            )
            task["matched_existing_task_id"] = match["matched_existing_task_id"]
            task["match_confidence"] = match["match_confidence"]

    dependencies = []
    for segment in transcript:
        dependency = extract_dependency_statement(segment["text"])
        if dependency:
            linked = link_dependency_semantically(
                dependency,
                tasks,
                threshold=0.50
            )
            dependencies.append({
                "source_segment_id": segment["segment_id"],
                **linked
            })

    graph = {task["task_id"]: [] for task in tasks if task.get("task_id")}

    for dependency in dependencies:
        task_id = dependency["task_id"]
        depends_on = dependency["depends_on"]
        if task_id and depends_on:
            if task_id not in graph:
                graph[task_id] = []
            if depends_on not in graph[task_id]:
                graph[task_id].append(depends_on)

    for task in tasks:
        task["depends_on"] = graph.get(task["task_id"], [])
        if task.get("state"):
            task["state"] = task["state"].capitalize()

    state_results = {}
    for task in tasks:
        if task["state"] is not None:
            update = {
                "state": task["state"],
                "meeting_id": task["meeting_id"],
                "meeting_date": reference_date,
                "source_segment_id": task["source_segment_id"],
                "text": next(
                    (
                        segment["text"]
                        for segment in transcript
                        if segment["segment_id"] == task["source_segment_id"]
                    ),
                    ""
                )
            }
            state_results[task["task_id"]] = reconstruct_task_state([update])

    risk_results = analyze_dependency_risk(
        tasks,
        graph,
        current_date=reference_date
    )

    return {
        "meeting_id": meeting_id,
        "tasks": tasks,
        "decisions": decisions,
        "dependencies": dependencies,
        "dependency_graph": graph,
        "state_reconstruction": state_results,
        "risk_analysis": risk_results
    }


def process_transcript_chunk(
    meeting_id: str,
    speaker: str,
    timestamp: str,
    text: str,
    segment_id: Optional[str] = None,
    reference_date: Optional[str] = None,
) -> Dict[str, Any]:
    return _GLOBAL_ENGINE.process_transcript_chunk(
        meeting_id=meeting_id,
        speaker=speaker,
        timestamp=timestamp,
        text=text,
        segment_id=segment_id,
        reference_date=reference_date,
    )


def finalize_meeting(
    meeting_id: str,
    reference_date: Optional[str] = None,
) -> Dict[str, Any]:
    return _GLOBAL_ENGINE.finalize_meeting(
        meeting_id=meeting_id,
        reference_date=reference_date,
    )


def process_meeting(
    meeting_id: str,
    transcript: List[Dict[str, Any]],
    reference_date: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    return _GLOBAL_ENGINE.process_meeting(
        meeting_id=meeting_id,
        transcript=transcript,
        reference_date=reference_date,
        metadata=metadata,
    )