# Real-Time Demo Guide — AI Meeting Action Tracker

## Prerequisites

```bash
# Install dependencies
pip install fastapi uvicorn sentence-transformers scikit-learn numpy pydantic

# Start the API server
python -m uvicorn ai_module.main:app --host 0.0.0.0 --port 8000
# OR
python ai_module/main.py
```

Swagger UI: http://localhost:8000/docs

---

## Demo 1: Four-Meeting Intelligence Demo

Run the complete end-to-end 4-meeting demonstration:

```bash
python demo_4_meetings.py
```

This demonstrates:
1. **Meeting 1**: Rahul assigns login module → T001 ASSIGNED
2. **Meeting 2**: Paraphrased update ("Authentication functionality is 50% complete") → resolved to T001, state IN_PROGRESS
3. **Meeting 3**: Login module blocked by missing API → T001 BLOCKED, risk HIGH
4. **Meeting 4**: Login module completed → T001 COMPLETED, progress 100%

Expected final output includes:
- Single canonical task T001 (same ID across all 4 meetings)
- Full state transition timeline: ASSIGNED → IN_PROGRESS → BLOCKED → COMPLETED
- 4 evidence records (one per meeting)
- Risk assessment: LOW (task completed)

---

## Demo 2: Real-Time Chunk Streaming Demo

```bash
python demo_chunks.py
```

This demonstrates:
- 5 transcript chunks streamed into LIVE_M001
- Chunk 5 is a duplicate of Chunk 4 → automatically ignored
- Mid-meeting task state queryable after each chunk
- Finalization reconciles everything into backend-ready JSON

---

## Demo 3: Persistence Restart Test

```bash
python test_persistence_restart.py
```

This demonstrates:
- Service processes Meeting 1, writes to disk
- Engine is deleted and re-created (simulating service restart)
- Meeting 2 (paraphrased) resolves to same T001 after restart
- Meeting 1 history remains intact

---

## Demo 4: API Endpoint Walkthrough

Start the server, then use these curl commands:

```bash
# Health check
curl http://localhost:8000/health

# Process a meeting
curl -X POST http://localhost:8000/ai/meetings/process \
  -H "Content-Type: application/json" \
  -d '{
    "meeting_id": "M001",
    "reference_date": "2026-09-01",
    "transcript": [
      {"speaker": "Rahul", "timestamp": "00:01:00", "text": "I will develop the login module."}
    ]
  }'

# Stream a chunk
curl -X POST http://localhost:8000/ai/meetings/M001/chunks \
  -H "Content-Type: application/json" \
  -d '{"speaker": "Rahul", "timestamp": "00:05:00", "text": "Authentication functionality is 50 percent complete."}'

# Finalize meeting
curl -X POST http://localhost:8000/ai/meetings/M001/finalize \
  -H "Content-Type: application/json" \
  -d '{"reference_date": "2026-09-05"}'

# Get all tasks
curl http://localhost:8000/ai/tasks

# Get task T001 details
curl http://localhost:8000/ai/tasks/T001

# Get timeline / evidence
curl http://localhost:8000/ai/tasks/T001/timeline
curl http://localhost:8000/ai/tasks/T001/evidence

# Get risks and contradictions
curl http://localhost:8000/ai/risks
curl http://localhost:8000/ai/contradictions

# Manager summary
curl http://localhost:8000/ai/summary
```

---

## Demo 5: Evaluation

```bash
python -m ai_module.evaluation.evaluator
```

Runs 5-meeting evaluation dataset and reports metrics.
Machine-readable report saved to `evaluation_report.json`.

---

## Run All Tests

```bash
python -m pytest ai_module/tests -v
```

Expected: **32 passed**

---

## Key Behavioral Points for Review

| Behavior | Description |
|----------|-------------|
| Cross-meeting entity resolution | "Authentication functionality" → resolves to same T001 created in M1 |
| Duplicate chunk dedup | Same speaker+timestamp+text → ignored |
| Persistence restart | T001 survives service restart and resolves correctly in M2 |
| Blocked task risk | BLOCKED state → HIGH risk with explainable reason |
| State history | Full ASSIGNED→IN_PROGRESS→BLOCKED→COMPLETED preserved |
| Evidence traceability | Every state change linked to meeting_id, speaker, timestamp, text |
| Contradiction detection | COMPLETED in M4, then IN_PROGRESS in M5 → flagged, not silently overwritten |
