"""
Phase 5 Persistence Restart Test.

Verifies:
1. Process Meeting 1 -> Task T001 is created and saved to disk.
2. Service is "restarted" (new engine loaded from files).
3. Process Meeting 2 with paraphrased reference.
4. Confirm it resolves to same T001.
5. Confirm Meeting 1 history remains intact.
"""
from __future__ import annotations
import json, os, sys, tempfile, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from ai_module.pipeline import MeetingIntelligenceEngine

def run_persistence_test():
    print("=" * 70)
    print(" PERSISTENCE RESTART TEST")
    print("=" * 70)

    data_dir = tempfile.mkdtemp(prefix="ai_meeting_test_")
    print(f"\n[i] Using temp data dir: {data_dir}")

    try:
        # --- SESSION 1: Create Task T001 ---
        print("\n[Session 1] Starting engine, processing Meeting 1...")
        engine_s1 = MeetingIntelligenceEngine(use_persistence=True, data_dir=data_dir)
        m1 = [{"speaker": "Rahul", "timestamp": "00:01:00", "text": "I will develop the login module."}]
        res1 = engine_s1.process_meeting("M1", m1, reference_date="2026-09-01")
        t1 = res1["tasks"][0]
        print(f"  -> Task Created: {t1['task_id']} | State: {t1['current_state']} | Desc: {t1['description']}")

        # Verify file was actually written
        task_file = os.path.join(data_dir, "tasks_memory.json")
        meeting_file = os.path.join(data_dir, "meetings_memory.json")
        assert os.path.exists(task_file), "tasks_memory.json not created!"
        assert os.path.exists(meeting_file), "meetings_memory.json not created!"
        print(f"  -> tasks_memory.json exists: [OK]")
        print(f"  -> meetings_memory.json exists: [OK]")

        with open(task_file) as f:
            disk_tasks = json.load(f)
        print(f"  -> Tasks on disk: {[t['task_id'] for t in disk_tasks]}")

        # --- "RESTART" (new engine, loads from same files) ---
        del engine_s1
        print("\n[Service Restart] Creating new engine from persisted files...")
        engine_s2 = MeetingIntelligenceEngine(use_persistence=True, data_dir=data_dir)
        loaded = engine_s2.task_memory.get_all_tasks()
        print(f"  -> Tasks loaded after restart: {[t['task_id'] for t in loaded]}")
        assert len(loaded) == 1, f"Expected 1 task after restart, got {len(loaded)}"
        assert loaded[0]["task_id"] == "T001", f"Expected T001, got {loaded[0]['task_id']}"
        print(f"  -> T001 correctly loaded: [OK]")

        # --- SESSION 2: Paraphrased reference ---
        print("\n[Session 2] Processing Meeting 2 (paraphrased reference to same task)...")
        m2 = [{"speaker": "Rahul", "timestamp": "00:05:00", "text": "Authentication functionality is 50 percent complete."}]
        res2 = engine_s2.process_meeting("M2", m2, reference_date="2026-09-05")
        t2 = res2["tasks"][0]
        print(f"  -> Resolved to Task: {t2['task_id']} | State: {t2['current_state']} | Progress: {t2['progress']}%")

        # Verify same task ID
        assert t2["task_id"] == "T001", f"Cross-meeting resolution FAILED: got {t2['task_id']} instead of T001"
        print(f"  -> Cross-meeting entity resolution: T001 [OK]")

        # Verify Meeting 1 history preserved
        t2_full = engine_s2.task_memory.get_task("T001")
        history = t2_full.get("state_history", [])
        print(f"  -> State history entries: {len(history)}")
        for h in history:
            print(f"     [{h['meeting_id']}] {h.get('state')} @ {h.get('timestamp')}")
        m1_meetings = [h for h in history if h.get("meeting_id") == "M1"]
        assert len(m1_meetings) > 0, "Meeting 1 history NOT preserved after restart!"
        print(f"  -> Meeting 1 history preserved: [OK]")

        print("\n" + "=" * 70)
        print(" PERSISTENCE RESTART TEST: ALL CHECKS PASSED [OK]")
        print("=" * 70)
        return True
    finally:
        shutil.rmtree(data_dir, ignore_errors=True)

if __name__ == "__main__":
    run_persistence_test()

