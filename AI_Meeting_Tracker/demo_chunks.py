"""
Phase 12: Real-Time Incremental Transcript Chunk Demonstration Script.

Demonstrates streaming chunk-by-chunk processing during an active meeting,
incremental state queries before finalization, and meeting finalization reconciliation.
"""

from __future__ import annotations
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from ai_module.pipeline import MeetingIntelligenceEngine
from ai_module.memory.repository import InMemoryTaskRepository, InMemoryMeetingRepository
from ai_module.memory.task_memory import TaskMemory
from ai_module.memory.meeting_memory import MeetingMemory


def run_chunk_demo():
    print("=" * 80)
    print(" AI MEETING ACTION TRACKER — REAL-TIME CHUNK STREAMING DEMONSTRATION")
    print("=" * 80)

    task_mem = TaskMemory(repository=InMemoryTaskRepository())
    meeting_mem = MeetingMemory(repository=InMemoryMeetingRepository())
    engine = MeetingIntelligenceEngine(task_memory=task_mem, meeting_memory=meeting_mem)

    meeting_id = "LIVE_M001"
    ref_date = "2026-10-02"

    chunks = [
        ("Maya", "00:01:30", "Maya will design the new dashboard wireframes by next Friday."),
        ("Rahul", "00:03:45", "I will implement the backend user authentication service."),
        ("Maya", "00:06:15", "The dashboard wireframes are around 40 percent complete."),
        ("Rahul", "00:09:20", "The user authentication service is blocked because the DB schema is incomplete."),
        ("Rahul", "00:09:20", "The user authentication service is blocked because the DB schema is incomplete."), # Duplicate chunk test!
    ]

    print(f"\n[>>>] STREAMING {len(chunks)} CHUNKS INTO LIVE MEETING '{meeting_id}'...")

    for idx, (speaker, ts, text) in enumerate(chunks, 1):
        chunk_res = engine.process_transcript_chunk(
            meeting_id=meeting_id,
            speaker=speaker,
            timestamp=ts,
            text=text,
            segment_id=f"chunk-{idx:03d}",
            reference_date=ref_date,
        )

        is_dup = chunk_res.get("duplicate", False)
        status_label = "[DUPLICATE IGNORED]" if is_dup else "[PROCESSED]"
        print(f"\n --- Chunk {idx} {status_label} ---")
        print(f" Speaker   : {speaker} @ {ts}")
        print(f" Text      : \"{text}\"")
        if not is_dup:
            print(f" Extracted : {len(chunk_res.get('extracted_tasks', []))} tasks extracted/updated")
            for t in chunk_res.get("extracted_tasks", []):
                print(f"   -> Task ID: {t.get('task_id')} | Desc: {t.get('description')} | State: {t.get('state')}")

        # Query mid-meeting state available immediately through API
        current_tasks = engine.task_memory.get_all_tasks()
        print(f" Mid-Meeting State: {len(current_tasks)} total tasks currently tracked in memory")

    print("\n[>>>] FINALIZING LIVE MEETING...")
    final_res = engine.finalize_meeting(meeting_id=meeting_id, reference_date=ref_date)

    print("\n" + "=" * 80)
    print(" RECONCILED FINAL MEETING SUMMARY:")
    print("=" * 80)
    print(f" Meeting ID : {final_res['meeting_id']}")
    print(f" Status     : {final_res['processing_status']}")
    print(f" Tasks      : {len(final_res['tasks'])}")
    for t in final_res["tasks"]:
        print(f"   -> [{t['task_id']}] {t['description']} | Owner: {t['owner']} | State: {t['current_state']} | Risk: {t['risk_level']}")

    print("\n" + "=" * 80)
    print(" STRUCTURED JSON OUTPUT:")
    print("=" * 80)
    print(json.dumps(final_res, indent=2))
    return final_res


if __name__ == "__main__":
    run_chunk_demo()
