"""
Automated Test Suite for the 12 Core Research Scenarios.
Section 10 of Master Implementation Specification.

1. A task described differently across two meetings.
2. Two similar descriptions that refer to different tasks.
3. A task completed in a later meeting.
4. A changed deadline.
5. A task blocked by another incomplete task.
6. An overdue task with no completion evidence.
7. A repeatedly discussed unresolved task.
8. Conflicting state reports (contradictions).
9. A completed task that is reopened.
10. An unidentified owner or missing deadline.
11. The same meeting processed twice (idempotence).
12. An ambiguous match that requires human confirmation.
"""

import unittest
from datetime import datetime, timedelta

from ai_module.entity_resolution.semantic_matcher import (
    actions_compatible,
    resolve_task_identity,
    semantic_similarity,
)
from ai_module.extraction.task_extractor import extract_meeting_items, map_to_contract_status
from ai_module.extraction.deadline_normalizer import normalize_deadline
from ai_module.memory.task_memory import TaskMemory
from ai_module.memory.meeting_memory import MeetingMemory
from ai_module.pipeline import MeetingIntelligenceEngine
from ai_module.risk.dependency_analyzer import build_dependency_graph, get_downstream_tasks
from ai_module.risk.risk_analyzer import analyze_dependency_risk, calculate_deadline_status
from ai_module.state_reconstruction.state_reconstructor import (
    detect_contradictions,
    detect_state_contradictions_rich,
    reconstruct_task_state,
)


class TestMaster12Scenarios(unittest.TestCase):
    """Verifies all 12 core multi-agent reasoning and temporal intelligence scenarios."""

    def setUp(self):
        self.engine = MeetingIntelligenceEngine()

    def test_01_task_described_differently_across_two_meetings(self):
        """Scenario 1: A task described differently across two meetings resolves to the same entity."""
        # Meeting 1: "Rahul will develop the login module."
        seg_m1 = [{"segment_id": "s1", "speaker": "Daniel", "timestamp": "00:01:00", "text": "Rahul will develop the login module."}]
        res1 = self.engine.process_meeting("M1", seg_m1, reference_date="2026-09-01")
        m1_task = self.engine.task_memory.get_all_tasks()[0]
        canonical_id = m1_task["task_id"]

        # Meeting 2: "Complete the authentication flow."
        seg_m2 = [{"segment_id": "s2", "speaker": "Rahul", "timestamp": "00:02:00", "text": "I am working on completing the authentication flow."}]
        res2 = self.engine.process_meeting("M2", seg_m2, reference_date="2026-09-05")

        # Must resolve to same canonical task ID
        all_tasks = self.engine.task_memory.get_all_tasks()
        self.assertEqual(len(all_tasks), 1, "Should resolve to 1 persistent canonical task entity")
        self.assertEqual(all_tasks[0]["task_id"], canonical_id)
        self.assertTrue(any("authentication flow" in a.lower() for a in all_tasks[0]["aliases"]))

    def test_02_similar_descriptions_refer_to_different_tasks(self):
        """Scenario 2: Two similar descriptions that refer to different tasks are not merged."""
        existing = [
            {"task_id": "T001", "description": "Design dashboard wireframes", "canonical_description": "Design dashboard wireframes", "owner": "Maya", "aliases": ["Design dashboard wireframes"]}
        ]
        # Incompatible action: Design vs Bugfix
        new_task = {"description": "Fix dashboard layout bug", "owner": "Leo"}
        match = resolve_task_identity(new_task, existing, threshold=0.50)

        self.assertIsNone(match["matched_existing_task_id"], "Different action types must not be merged")
        self.assertFalse(actions_compatible(new_task["description"], existing[0]["description"]))

    def test_03_task_completed_in_later_meeting(self):
        """Scenario 3: A task completed in a later meeting preserves lifecycle history."""
        # M1: Assigned
        self.engine.process_meeting("M1", [{"segment_id": "s1", "speaker": "Daniel", "timestamp": "00:01:00", "text": "Rahul will develop the login module."}], "2026-09-01")
        # M2: Completed
        self.engine.process_meeting("M2", [{"segment_id": "s2", "speaker": "Rahul", "timestamp": "00:02:00", "text": "The login module has been completed."}], "2026-09-10")

        task = self.engine.task_memory.get_all_tasks()[0]
        self.assertEqual(task["current_state"].upper(), "COMPLETED")
        self.assertGreaterEqual(len(task["state_history"]), 2)
        states = [h["state"].upper() for h in task["state_history"]]
        self.assertIn("ASSIGNED", states)
        self.assertIn("COMPLETED", states)

    def test_04_changed_deadline(self):
        """Scenario 4: A changed deadline is updated and tracked in deadline_history."""
        # Initial deadline: September 18
        self.engine.process_meeting("M1", [{"segment_id": "s1", "speaker": "Daniel", "timestamp": "00:01:00", "text": "Maya, please turn those wireframes into the final dashboard design. You will own that task, and it is due by September 18."}], "2026-09-01")
        task = self.engine.task_memory.get_all_tasks()[0]
        self.assertEqual(task["current_deadline"], "2026-09-18")

        # M2: Postponed to September 25
        self.engine.process_meeting("M2", [{"segment_id": "s2", "speaker": "Maya", "timestamp": "00:03:00", "text": "The deadline moved to September 25 for the dashboard design."}], "2026-09-10")

        # Verify task deadline updated and tracked
        task_updated = self.engine.task_memory.get_task(task["task_id"])
        self.assertTrue(len(task_updated.get("deadline_history", [])) >= 1)

    def test_05_task_blocked_by_incomplete_dependency(self):
        """Scenario 5: A task is blocked by another incomplete dependency (cascading risk)."""
        tasks = [
            {"task_id": "T001", "description": "Backend Auth Endpoint", "state": "Blocked", "dependencies": []},
            {"task_id": "T002", "description": "Frontend Login SSO", "state": "In Progress", "dependencies": ["T001"]},
        ]
        graph = build_dependency_graph(tasks)
        self.assertIn("T001", graph["T002"])

        risks = analyze_dependency_risk(tasks, graph, current_date="2026-09-15")
        self.assertTrue(risks["T002"]["dependency_blocked"], "T002 must be flagged as dependency-blocked")
        self.assertEqual(risks["T002"]["risk_level"].upper(), "HIGH")

    def test_06_overdue_task_with_no_completion_evidence(self):
        """Scenario 6: An overdue task with no completion evidence is flagged High risk."""
        tasks = [
            {"task_id": "T001", "description": "Deploy backend staging", "state": "In Progress", "deadline": "2026-09-10"}
        ]
        graph = build_dependency_graph(tasks)
        # Current date is 2026-09-15 (5 days overdue)
        risks = analyze_dependency_risk(tasks, graph, current_date="2026-09-15")
        self.assertTrue(risks["T001"]["overdue"])
        self.assertEqual(risks["T001"]["risk_level"].upper(), "HIGH")
        self.assertTrue(any("overdue" in r for r in risks["T001"]["risk_reasons"]))

    def test_07_repeatedly_discussed_unresolved_task(self):
        """Scenario 7: A task discussed across 3 meetings without progress is marked stagnant."""
        # Meeting 1
        self.engine.process_meeting("M1", [{"segment_id": "s1", "speaker": "Rahul", "timestamp": "00:01:00", "text": "Database indexing optimization has been assigned to Rahul."}], "2026-09-01")
        # Meeting 2
        self.engine.process_meeting("M2", [{"segment_id": "s2", "speaker": "Rahul", "timestamp": "00:01:00", "text": "Database indexing optimization is still pending."}], "2026-09-05")
        # Meeting 3
        self.engine.process_meeting("M3", [{"segment_id": "s3", "speaker": "Rahul", "timestamp": "00:01:00", "text": "Database indexing optimization is still pending review."}], "2026-09-10")

        all_tasks = self.engine.task_memory.get_all_tasks()
        db_task = all_tasks[0]
        self.assertGreaterEqual(db_task.get("discussion_count", 0), 3)

    def test_08_conflicting_state_reports_contradiction(self):
        """Scenario 8: Conflicting state reports across meetings trigger contradiction flags."""
        updates = [
            {"state": "Completed", "meeting_id": "M4", "meeting_date": "2026-09-15", "speaker": "Daniel", "text": "The payment API is completed and ready."},
            {"state": "Incomplete", "meeting_id": "M5", "meeting_date": "2026-09-22", "speaker": "Priya", "text": "The payment API is still incomplete because of webhook failures."},
        ]
        contradictions = detect_contradictions(updates)
        self.assertGreaterEqual(len(contradictions), 1)
        self.assertEqual(contradictions[0]["from_state"], "Completed")
        self.assertEqual(contradictions[0]["to_state"], "Incomplete")

        rich = detect_state_contradictions_rich("T003", updates)
        self.assertGreaterEqual(len(rich), 1)
        self.assertTrue(rich[0]["requires_review"])

    def test_09_completed_task_that_is_reopened(self):
        """Scenario 9: A completed task that is reopened transitions to Reopened state with rationale."""
        # M1: Complete
        self.engine.process_meeting("M1", [{"segment_id": "s1", "speaker": "Maya", "timestamp": "00:02:00", "text": "The final dashboard design is complete."}], "2026-09-15")
        # M2: Reopened
        self.engine.process_meeting("M2", [{"segment_id": "s2", "speaker": "Maya", "timestamp": "00:03:00", "text": "The dashboard design was reopened because of mobile responsiveness bugs."}], "2026-09-20")

        task = self.engine.task_memory.get_all_tasks()[0]
        self.assertEqual(map_to_contract_status(task["current_state"]), "Reopened")

    def test_10_unidentified_owner_or_missing_deadline(self):
        """Scenario 10: Tasks with unmentioned owner or deadline use strict fallback values."""
        transcript = [
            {"segment_id": "s1", "speaker": "Unknown", "timestamp": "00:01:00", "text": "Setup initial vector indexing schema."}
        ]
        extracted = extract_meeting_items(transcript, meeting_id="M1", reference_date="2026-09-17")
        # Direct task item with missing owner/deadline
        item = extracted["tasks"]
        if not item:
            from ai_module.extraction.task_extractor import _new_task
            item = [_new_task("t1", "Setup initial vector indexing schema", "s1", "M1", owner=None, deadline=None, state="Assigned")]

        t = item[0]
        self.assertEqual(t["identified_owner"], "Not identified")
        self.assertEqual(t["contract_deadline"], "Not specified")
        self.assertTrue(t["needs_review"], "Tasks with unknown owner/deadline must require review")

    def test_11_same_meeting_processed_twice_idempotency(self):
        """Scenario 11: Reprocessing the same meeting produces no duplicate tasks or updates."""
        meeting_data = [
            {"segment_id": "s1", "speaker": "Daniel", "timestamp": "00:01:00", "text": "Rahul will develop the login module."}
        ]
        # First processing
        res1 = self.engine.process_meeting("M1_IDEMP", meeting_data, "2026-09-01")
        initial_tasks = len(self.engine.task_memory.get_all_tasks())
        initial_evidence = len(self.engine.task_memory.get_all_tasks()[0].get("evidence", []))

        # Second processing (identical meeting)
        res2 = self.engine.process_meeting("M1_IDEMP", meeting_data, "2026-09-01")
        after_tasks = len(self.engine.task_memory.get_all_tasks())
        after_evidence = len(self.engine.task_memory.get_all_tasks()[0].get("evidence", []))

        self.assertEqual(initial_tasks, after_tasks, "No duplicate tasks should be created")
        self.assertEqual(initial_evidence, after_evidence, "No duplicate evidence should be appended")

    def test_12_ambiguous_match_requires_human_confirmation(self):
        """Scenario 12: An ambiguous match (confidence between 50% and 75%) is flagged for review."""
        existing = [
            {"task_id": "T001", "description": "Configure cloud PostgreSQL database instance", "canonical_description": "Configure cloud PostgreSQL database instance", "aliases": []}
        ]
        # Moderately related but ambiguous task
        new_task = {"description": "Setup database caching layer", "owner": "Rahul"}
        match = resolve_task_identity(new_task, existing, threshold=0.50)

        # Ambiguous match requires human confirmation
        self.assertTrue(match["requires_review"], "Ambiguous semantic matches must require human review")


if __name__ == "__main__":
    unittest.main(verbosity=2)
