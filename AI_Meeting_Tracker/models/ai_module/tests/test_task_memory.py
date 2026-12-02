from ai_module.state_reconstruction.task_memory import TaskMemory


def test_multi_meeting_task_memory():

    memory = TaskMemory()

    task = {
        "task_id": "T1",
        "description": "Implement login module",
        "owner": "Rahul",
        "deadline": "2026-09-20",
        "state": "Assigned",
        "source_segment_id": "seg-101",
        "depends_on": []
    }

    memory.add_task_update(
        task_id="T1",
        task=task,
        meeting_id="M1",
        meeting_date="2026-09-01",
        evidence_text="Rahul will implement the login module."
    )

    task["state"] = "In Progress"

    memory.add_task_update(
        task_id="T1",
        task=task,
        meeting_id="M2",
        meeting_date="2026-09-05",
        evidence_text="The login module is currently in progress."
    )

    task["state"] = "Blocked"

    memory.add_task_update(
        task_id="T1",
        task=task,
        meeting_id="M3",
        meeting_date="2026-09-10",
        evidence_text="The login module is blocked by the API."
    )

    task["state"] = "Completed"

    memory.add_task_update(
        task_id="T1",
        task=task,
        meeting_id="M4",
        meeting_date="2026-09-15",
        evidence_text="The login module has been completed."
    )

    result = memory.get_task("T1")

    print("Task:", result["description"])
    print("Owner:", result["owner"])
    print("Deadline:", result["deadline"])
    print()

    print("History:")

    for update in result["history"]:
        print(
            update["meeting_id"],
            "|",
            update["meeting_date"],
            "|",
            update["state"],
            "|",
            update["source_segment_id"]
        )

    assert len(result["history"]) == 4
    assert result["history"][0]["state"] == "Assigned"
    assert result["history"][1]["state"] == "In Progress"
    assert result["history"][2]["state"] == "Blocked"
    assert result["history"][3]["state"] == "Completed"

    print()
    print("Multi-Meeting Task Memory Test Passed!")


def test_repeated_assignment_does_not_regress_task_state():
    memory = TaskMemory()

    memory.add_new_task({
        "task_id": "T_REGRESSION",
        "description": "Implement login module",
        "owner": "Rahul",
        "state": "Assigned",
        "progress": 0,
    })

    memory.add_task_update(
        task_id="T_REGRESSION",
        task={
            "description": "Implement login module",
            "state": "In Progress",
            "progress": 50,
        },
        meeting_id="M2",
        meeting_date="2026-09-05",
        evidence_text="Login module is 50 percent complete.",
    )

    memory.add_task_update(
        task_id="T_REGRESSION",
        task={
            "description": "Implement login module",
            "state": "Assigned",
        },
        meeting_id="M3",
        meeting_date="2026-09-10",
        evidence_text="Rahul will develop the login module.",
    )

    result = memory.get_task("T_REGRESSION")

    assert result["current_state"] == "In Progress"
    assert result["progress"] == 50
if __name__ == "__main__":
    test_multi_meeting_task_memory()



def test_duplicate_evidence_same_segment_is_not_appended():
    memory = TaskMemory()
    memory.add_new_task({
        "task_id": "T_EVIDENCE_DEDUPE",
        "description": "Implement login module",
        "state": "Assigned",
    })

    memory.add_task_update(
        task_id="T_EVIDENCE_DEDUPE",
        task={"description": "Implement login module", "state": "Assigned", "source_segment_id": "seg-1"},
        meeting_id="M1",
        meeting_date="2026-09-01",
        evidence_text="Rahul will develop the login module.",
        speaker="Rahul",
        timestamp="00:01:00",
    )
    memory.add_task_update(
        task_id="T_EVIDENCE_DEDUPE",
        task={"description": "Implement login module", "state": "In Progress", "source_segment_id": "seg-1"},
        meeting_id="M1",
        meeting_date="2026-09-01",
        evidence_text=" Rahul will develop the   login module. ",
        speaker="Rahul",
        timestamp="00:01:00",
    )

    evidence = memory.get_task_evidence("T_EVIDENCE_DEDUPE")
    assert len(evidence) == 1
    assert evidence[0]["evidence_type"] == "assignment"


def test_same_evidence_text_from_different_segments_is_preserved():
    memory = TaskMemory()
    memory.add_new_task({
        "task_id": "T_REPEAT_EVIDENCE",
        "description": "Implement login module",
        "state": "Assigned",
    })

    for meeting_id, segment_id in (("M1", "seg-1"), ("M2", "seg-2")):
        memory.add_task_update(
            task_id="T_REPEAT_EVIDENCE",
            task={"description": "Implement login module", "state": "Assigned", "source_segment_id": segment_id},
            meeting_id=meeting_id,
            meeting_date="2026-09-01",
            evidence_text="Rahul will develop the login module.",
            speaker="Rahul",
            timestamp="00:01:00",
        )

    assert len(memory.get_task_evidence("T_REPEAT_EVIDENCE")) == 2
