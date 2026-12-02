# AI Meeting Action Tracker — AI/ML Module

**Multi-Agent Meeting Intelligence System with Cross-Meeting Task Entity Resolution and Dependency-Aware Risk Assessment**

---

## Overview

This module solves the research problem of **Evidence-Aware Temporal Reconstruction of Project Task State from Multi-Meeting Conversations**.

It is NOT a meeting summarizer. It tracks **how project tasks evolve across meetings**, maintains stable task identities, reconstructs states from evidence, and exposes structured results to the backend.

---

## Architecture

```
Meeting Audio / Transcript
        ↓
Speech-to-Text Adapter (audio_adapter.py)
        ↓
Timestamped Transcript Segments
        ↓
Task Extractor (extraction/task_extractor.py)
        ↓
Entity Resolution (entity_resolution/semantic_matcher.py)
  - Sentence Transformer embeddings (all-MiniLM-L6-v2)
  - Domain synonym matching
  - Owner/speaker continuity
        ↓
Dependency Extractor (risk/dependency_extractor.py)
        ↓
State Reconstructor (state_reconstruction/state_reconstructor.py)
        ↓
Risk Analyzer (risk/risk_analyzer.py)
        ↓
Persistent Memory (memory/task_memory.py + memory/meeting_memory.py)
  - JSON file-backed persistence (tasks_memory.json, meetings_memory.json)
        ↓
FastAPI REST API (main.py)
        ↓
Backend Consumer
```

---

## Module Map

| Module | File | Purpose |
|--------|------|---------|
| **API Server** | `main.py` | FastAPI REST endpoints |
| **Service Layer** | `service.py` | Clean facade for backend |
| **Pipeline Engine** | `pipeline.py` | `MeetingIntelligenceEngine` orchestrator |
| **Task Extraction** | `extraction/task_extractor.py` | Regex-based extraction from transcript text |
| **Progress Extraction** | `extraction/progress_extractor.py` | Numerical and qualitative progress |
| **Deadline Normalization** | `extraction/deadline_normalizer.py` | Natural language → ISO date |
| **Entity Resolution** | `entity_resolution/semantic_matcher.py` | Cross-meeting task identity matching |
| **Dependency Extraction** | `risk/dependency_extractor.py` | Directed dependency statement extraction |
| **Dependency Analysis** | `risk/dependency_analyzer.py` | Dependency graph construction |
| **Risk Analysis** | `risk/risk_analyzer.py` | Multi-factor explainable risk scoring |
| **State Reconstruction** | `state_reconstruction/state_reconstructor.py` | State transitions, contradictions, evidence |
| **Task Memory** | `memory/task_memory.py` | Persistent canonical task entities |
| **Meeting Memory** | `memory/meeting_memory.py` | Meeting-level records |
| **Repository** | `memory/repository.py` | In-memory and JSON file storage backends |
| **Schemas** | `schemas/models.py` | Pydantic-like data models |
| **Evaluator** | `evaluation/evaluator.py` | Reproducible evaluation framework |
| **Audio Adapter** | `audio_adapter.py` | Speech-to-Text adapter (Whisper-compatible) |

---

## Installation

```bash
# Install Python dependencies
pip install fastapi uvicorn sentence-transformers scikit-learn numpy pydantic

# Optional: Audio processing (for live meeting audio)
pip install openai-whisper
# or
pip install faster-whisper
```

---

## Running the Service

```bash
# From the project root:
python -m uvicorn ai_module.main:app --host 0.0.0.0 --port 8000

# Or directly:
python ai_module/main.py
```

API docs at: http://localhost:8000/docs

---

## Running the Demos

### 4-Meeting Intelligence Demo
```bash
python demo_4_meetings.py
```

### Real-Time Chunk Streaming Demo
```bash
python demo_chunks.py
```

### Persistence Restart Test
```bash
python test_persistence_restart.py
```

---

## Running Tests

```bash
python -m pytest ai_module/tests -v
```

Expected: **32 passed**

---

## Running Evaluation

```bash
python -m ai_module.evaluation.evaluator
```

---

## API Endpoints

### Health
| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Service health check |

### Meetings
| Method | Path | Description |
|--------|------|-------------|
| POST | `/ai/meetings/process` | Process full transcript batch |
| POST | `/ai/meetings/process_audio` | Process audio file via STT adapter |
| POST | `/ai/meetings/{meeting_id}/chunks` | Stream transcript chunk (real-time) |
| POST | `/ai/meetings/{meeting_id}/finalize` | Finalize streaming meeting |

### Tasks
| Method | Path | Description |
|--------|------|-------------|
| GET | `/ai/tasks` | All canonical tasks with risk |
| GET | `/ai/tasks/{task_id}` | Single task full details |
| GET | `/ai/tasks/{task_id}/timeline` | Evidence-aware state timeline |
| GET | `/ai/tasks/{task_id}/evidence` | Raw evidence records |

### Analysis
| Method | Path | Description |
|--------|------|-------------|
| GET | `/ai/dependencies` | Directed dependency graph |
| GET | `/ai/risks` | Risk assessment for all tasks |
| GET | `/ai/contradictions` | Cross-meeting state contradictions |
| GET | `/ai/summary` | Executive manager summary |

---

## Persistence

By default, the global `_GLOBAL_ENGINE` uses JSON file persistence:
- `tasks_memory.json` — all canonical task entities
- `meetings_memory.json` — all meeting records

Files are written on every save. New engine instances reload automatically on startup.

To use in-memory only (for tests):
```python
from ai_module.pipeline import MeetingIntelligenceEngine
engine = MeetingIntelligenceEngine()  # in-memory only
```

To use file persistence:
```python
engine = MeetingIntelligenceEngine(use_persistence=True, data_dir="/path/to/data")
```

---

## Real-Time Processing Architecture

### Batch Mode
```python
from ai_module.service import MeetingTrackerService
svc = MeetingTrackerService()
result = svc.process_meeting("M001", transcript_list, reference_date="2026-09-01")
```

### Incremental / Streaming Mode
```python
# Per chunk
svc.process_transcript_chunk("M001", speaker="Rahul", timestamp="00:01:00", text="I will develop the login module.")

# Query mid-meeting state immediately
tasks = svc.get_current_tasks()

# Finalize once all chunks are received
result = svc.finalize_meeting("M001")
```

---

## Entity Resolution

`resolve_task_identity()` uses multi-factor scoring:

| Factor | Weight |
|--------|--------|
| Semantic similarity (sentence transformer) | 65% |
| Action category compatibility | 25% |
| Keyword overlap | 10% |
| Domain synonym bonus | +10% |
| Same owner/speaker continuity | +8% |
| Same project context | +5% |

Scores below the 0.50 threshold are flagged `requires_review=True`.

---

## Task States

Supported states:
`ASSIGNED`, `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `CANCELLED`, `REOPENED`, `UNKNOWN`

Valid transitions include reopened tasks and back-transitions (BLOCKED → IN_PROGRESS).

---

## Evidence Model

Every state change preserves:
```json
{
  "meeting_id": "M003",
  "speaker": "Rahul",
  "timestamp": "00:10:00",
  "text": "The login module is blocked because the authentication API is not ready.",
  "evidence_type": "state_update",
  "confidence": 0.90
}
```

---

## Limitations

1. **Speech-to-Text**: Whisper STT requires `openai-whisper` or `faster-whisper` to be installed. Transcript-based fallback is always available.
2. **Entity resolution**: Works best when speaker names are consistent across meetings.
3. **State transition F1**: 80% (some edge-case transitions from qualitative phrases).
4. **Concurrency**: Current implementation is single-threaded. Add locking for multi-thread production use.
5. **Large transcripts**: Full embedding computation per segment; cached after first pass.

---

## Evaluation Results

| Metric | Score |
|--------|-------|
| task_identity_f1 | 100% |
| task_identity_precision | 100% |
| task_identity_recall | 100% |
| state_accuracy | 100% |
| state_transition_f1 | 80% |
| deadline_accuracy | 100% |
| evidence_f1 | 100% |
| dependency_f1 | 100% |
| contradiction_detection_f1 | 100% |
| current_state_accuracy | 100% |
| timeline_accuracy | 100% |
