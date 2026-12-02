"""
Phase 12: End-to-End Four-Meeting Real-Time Demonstration Script.

Demonstrates:
Meeting 1: Rahul assigns "develop the login module" -> T001 ASSIGNED
Meeting 2: Rahul reports "Authentication functionality is 50 percent complete." -> T001 IN_PROGRESS (50%)
Meeting 3: Rahul reports "The login module is blocked because the authentication API is not ready." -> T001 BLOCKED (Risk: HIGH)
Meeting 4: Rahul reports "The login module has been completed." -> T001 COMPLETED (Progress: 100%)

Executes actual pipeline calls without hardcoding final output states.
"""

from __future__ import annotations
import json
import os
import sys

# Ensure ai_module is importable
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from ai_module.pipeline import MeetingIntelligenceEngine
from ai_module.memory.repository import InMemoryTaskRepository, InMemoryMeetingRepository
from ai_module.memory.task_memory import TaskMemory
from ai_module.memory.meeting_memory import MeetingMemory


def run_four_meeting_demo():
    print("=" * 80)
    print(" AI MEETING ACTION TRACKER — 4-MEETING INTELLIGENCE DEMONSTRATION")
    print("=" * 80)

    # Initialize clean pipeline memory engine
    task_mem = TaskMemory(repository=InMemoryTaskRepository())
    meeting_mem = MeetingMemory(repository=InMemoryMeetingRepository())
    engine = MeetingIntelligenceEngine(task_memory=task_mem, meeting_memory=meeting_mem)

    # MEETING 1
    print("\n[>>>] MEETING 1 (2026-09-01): Initial Assignment")
    m1_transcript = [
        {"speaker": "Rahul", "timestamp": "00:01:00", "text": "I will develop the login module."}
    ]
    res1 = engine.process_meeting("M1", m1_transcript, reference_date="2026-09-01")
    t1 = res1["tasks"][0] if res1["tasks"] else {}
    print(f" -> Task ID: {t1.get('task_id')}")
    print(f" -> Description: {t1.get('description')}")
    print(f" -> Current State: {t1.get('current_state')}")
    print(f" -> Owner: {t1.get('owner')}")

    # MEETING 2
    print("\n[>>>] MEETING 2 (2026-09-05): Paraphrased Progress Update")
    m2_transcript = [
        {"speaker": "Rahul", "timestamp": "00:05:00", "text": "Authentication functionality is 50 percent complete."}
    ]
    res2 = engine.process_meeting("M2", m2_transcript, reference_date="2026-09-05")
    t2 = res2["tasks"][0] if res2["tasks"] else {}
    print(f" -> Resolved Task ID: {t2.get('task_id')} (Canonical Match Confidence: {t2.get('match_confidence')})")
    print(f" -> Updated State: {t2.get('current_state')}")
    print(f" -> Reported Progress: {t2.get('progress')}%")

    # MEETING 3
    print("\n[>>>] MEETING 3 (2026-09-10): Dependency & Blocker Flag")
    m3_transcript = [
        {"speaker": "Rahul", "timestamp": "00:10:00", "text": "The login module is blocked because the authentication API is not ready."}
    ]
    res3 = engine.process_meeting("M3", m3_transcript, reference_date="2026-09-10")
    t3 = res3["tasks"][0] if res3["tasks"] else {}
    print(f" -> Task ID: {t3.get('task_id')}")
    print(f" -> Updated State: {t3.get('current_state')}")
    print(f" -> Risk Level: {t3.get('risk_level')}")
    print(f" -> Risk Reasons: {t3.get('risk_reasons')}")

    # MEETING 4
    print("\n[>>>] MEETING 4 (2026-09-15): Final Resolution & Completion")
    m4_transcript = [
        {"speaker": "Rahul", "timestamp": "00:15:00", "text": "The login module has been completed."}
    ]
    res4 = engine.process_meeting("M4", m4_transcript, reference_date="2026-09-15")
    t4 = res4["tasks"][0] if res4["tasks"] else {}
    print(f" -> Task ID: {t4.get('task_id')}")
    print(f" -> Final State: {t4.get('current_state')}")
    print(f" -> Final Progress: {t4.get('progress')}%")
    print(f" -> Total Historical Evidence Records: {len(t4.get('evidence', []))}")
    print(f" -> State Transition Timeline:")
    for step in t4.get("state_history", []):
        print(f"     - [{step.get('meeting_id')}] {step.get('speaker')} @ {step.get('timestamp')}: {step.get('state')}")

    print("\n" + "=" * 80)
    print(" FULL STRUCTURED FINAL TASK OUTPUT:")
    print("=" * 80)
    print(json.dumps(res4, indent=2))
    return res4


if __name__ == "__main__":
    run_four_meeting_demo()
