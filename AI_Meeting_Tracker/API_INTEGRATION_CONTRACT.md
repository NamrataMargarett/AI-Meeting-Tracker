# AI Meeting Action Tracker — API Integration Contract

## Base URL
```
http://localhost:8000
```

## Common Headers
```
Content-Type: application/json
```

---

## Endpoints

### GET /health
**Response:**
```json
{ "status": "healthy", "service": "AI Meeting Action Tracker Engine" }
```

---

### POST /ai/meetings/process
Process a complete meeting transcript in batch mode.

**Request:**
```json
{
  "meeting_id": "M001",
  "reference_date": "2026-09-01",
  "transcript": [
    { "segment_id": "seg-001", "speaker": "Rahul", "timestamp": "00:01:00", "text": "I will develop the login module." },
    { "segment_id": "seg-002", "speaker": "Maya", "timestamp": "00:02:00", "text": "The login module depends on the authentication API." }
  ],
  "metadata": {}
}
```

**Response:**
```json
{
  "meeting_id": "M001",
  "processing_status": "completed",
  "tasks": [
    {
      "task_id": "T001",
      "description": "develop the login module",
      "aliases": ["develop the login module"],
      "owner": "Rahul",
      "current_state": "ASSIGNED",
      "progress": null,
      "deadline": null,
      "risk_level": "LOW",
      "risk_reasons": ["task is progressing normally"],
      "match_confidence": 0.9,
      "evidence": [
        {
          "meeting_id": "M001",
          "speaker": "Rahul",
          "timestamp": "00:01:00",
          "text": "I will develop the login module."
        }
      ],
      "state_history": [
        { "state": "ASSIGNED", "meeting_id": "M001", "timestamp": "00:01:00", "speaker": "Rahul" }
      ],
      "deadline_history": [],
      "repeated_unresolved_task": false
    }
  ],
  "dependencies": [],
  "contradictions": [],
  "risks": [
    { "task_id": "T001", "risk_level": "LOW", "risk_reasons": ["task is progressing normally"], "dependency_blocked": false, "overdue": false, "at_risk": false }
  ]
}
```

---

### POST /ai/meetings/{meeting_id}/chunks
Stream a single transcript chunk incrementally during a live meeting.

**Request:**
```json
{
  "speaker": "Rahul",
  "timestamp": "00:05:30",
  "text": "Authentication functionality is 50 percent complete.",
  "segment_id": "chunk-003",
  "reference_date": "2026-09-05"
}
```

**Response (new/updated task):**
```json
{
  "status": "success",
  "meeting_id": "M001",
  "segment_id": "chunk-003",
  "extracted_tasks": [
    { "task_id": "T001", "description": "Authentication functionality", "state": "in_progress", "match_confidence": 0.85, "matched_existing_task_id": "T001" }
  ],
  "extracted_decisions": [],
  "detected_dependency": null
}
```

**Response (duplicate ignored):**
```json
{
  "status": "success",
  "meeting_id": "M001",
  "segment_id": "chunk-003",
  "message": "Duplicate chunk ignored",
  "extracted_tasks": [],
  "extracted_decisions": [],
  "detected_dependency": null,
  "duplicate": true
}
```

---

### POST /ai/meetings/{meeting_id}/finalize
Finalize a meeting after all chunks have been streamed.

**Request (optional body):**
```json
{ "reference_date": "2026-09-05" }
```

**Response:** Same as `/ai/meetings/process` response.

---

### GET /ai/tasks
Get all current canonical task entities.

**Response:**
```json
[
  {
    "task_id": "T001",
    "description": "develop the login module",
    "aliases": ["develop the login module", "Authentication functionality", "login module"],
    "owner": "Rahul",
    "current_state": "IN_PROGRESS",
    "progress": 50,
    "deadline": null,
    "risk_level": "LOW",
    "risk_reasons": ["task is progressing normally"],
    "dependencies": [],
    "repeated_unresolved_task": false
  }
]
```

---

### GET /ai/tasks/{task_id}
Get full details of a specific task including full history.

**Response:** Full task entity with state_history, evidence, deadline_history.

**Error (404):**
```json
{ "detail": "Task 'T999' not found." }
```

---

### GET /ai/tasks/{task_id}/timeline
Get evidence-aware state transition timeline.

**Response:**
```json
[
  { "state": "ASSIGNED", "meeting_id": "M001", "timestamp": "00:01:00", "speaker": "Rahul", "evidence": "I will develop the login module." },
  { "state": "IN_PROGRESS", "meeting_id": "M002", "timestamp": "00:05:00", "speaker": "Rahul", "evidence": "Authentication functionality is 50 percent complete." }
]
```

---

### GET /ai/tasks/{task_id}/evidence
Get all raw evidence records for a task.

**Response:**
```json
[
  {
    "meeting_id": "M001",
    "speaker": "Rahul",
    "timestamp": "00:01:00",
    "text": "I will develop the login module.",
    "evidence_type": "assignment",
    "confidence": 0.9
  }
]
```

---

### GET /ai/dependencies
Get the directed dependency graph.

**Response:**
```json
{
  "graph": { "T001": ["T002"], "T002": [] },
  "dependencies": [
    { "source": "T001", "target": "T002", "relationship": "depends_on" }
  ]
}
```

---

### GET /ai/risks?current_date=YYYY-MM-DD
Get risk assessment for all tasks.

**Response:**
```json
[
  {
    "task_id": "T001",
    "risk_level": "HIGH",
    "risk_reasons": ["task is currently blocked", "repeatedly discussed across meetings without progress"],
    "dependency_blocked": false,
    "overdue": false,
    "at_risk": false
  }
]
```

---

### GET /ai/contradictions
Get cross-meeting state contradictions requiring human review.

**Response:**
```json
[
  {
    "task_id": "T001",
    "contradiction_type": "state_conflict",
    "state_a": "COMPLETED",
    "meeting_a": "M004",
    "state_b": "IN_PROGRESS",
    "meeting_b": "M005",
    "requires_review": true
  }
]
```

---

### GET /ai/summary
Executive manager summary.

**Response:**
```json
{
  "total_tasks": 5,
  "blocked_tasks_count": 1,
  "high_risk_tasks_count": 2,
  "stalled_tasks_count": 0,
  "contradictions_count": 0,
  "high_risk_tasks": [],
  "stalled_tasks": [],
  "contradictions": []
}
```

---

## Error Responses

All errors return structured JSON:
```json
{
  "status": "error",
  "error_code": "INVALID_MEETING_ID",
  "message": "Meeting ID cannot be empty."
}
```

Common error codes:
- `INVALID_MEETING_ID`
- `INVALID_TRANSCRIPT`
- `EMPTY_CHUNK`
- `PROCESSING_ERROR`
- `AUDIO_PROCESSING_ERROR`
