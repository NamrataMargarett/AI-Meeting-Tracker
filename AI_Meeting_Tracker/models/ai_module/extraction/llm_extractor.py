"""
LLM-Enhanced Information Extraction Module.

Provides dual-engine task, decision, blocker, and dependency extraction:
1. High-capability LLM extraction (Google Gemini / OpenAI / Anthropic) when API keys are available.
2. Robust, deterministic regex & rule-based extraction fallback when offline or no API key is set.

Ensures seamless compatibility with Section 2 of SHARED_TEAM_PARAMETERS_AND_CONTRACTS.md:
- Enforced 6 contract statuses: Assigned, In Progress, Delayed, Blocked, Completed, Reopened
- Fallback owner: "Not identified"
- Fallback deadline: "Not specified"
- Review threshold: needs_review = True if confidence < 75%
"""

from __future__ import annotations
import json
import logging
import os
import re
from typing import Any, Dict, List, Optional
import urllib.request
import urllib.error

from ai_module.extraction.task_extractor import extract_meeting_items, map_to_contract_status
from ai_module.extraction.deadline_normalizer import normalize_deadline

logger = logging.getLogger("ai_meeting_action_tracker.llm_extractor")

LLM_EXTRACTION_SYSTEM_PROMPT = """
You are an expert Project Intelligence AI that extracts action items, commitments, decisions, and blockers from project meeting transcripts.

For the provided transcript:
1. Extract all tasks and action items.
   - task_name: Concise, professional summary of the action item.
   - identified_owner: Specific person responsible (e.g. "Rahul Sharma"). If unclear or unassigned, return exactly "Not identified".
   - deadline: Exact date in YYYY-MM-DD format (normalize relative dates like "Friday", "next week", "Sept 20"). If none mentioned, return exactly "Not specified".
   - proposed_status: Must be one of ["Assigned", "In Progress", "Delayed", "Blocked", "Completed", "Reopened"].
   - confidence_score: Integer 0-100 indicating extraction certainty.
   - needs_review: true if confidence_score < 75 or owner/deadline missing or uncertain, else false.
   - dependencies: List of task names or requirements this task explicitly depends on or is blocked by.
   - evidence_quote: Verbatim quote from the transcript supporting this extraction.
2. Extract all key decisions agreed upon during the meeting.
3. Extract all explicit blockers or obstacles halting progress.
4. Extract all progress updates with specific percentages or completed milestones.

Return ONLY valid JSON matching this exact structure:
{
  "tasks": [
    {
      "task_name": "Implement OAuth2 SSO Login Module",
      "identified_owner": "Rahul Sharma",
      "deadline": "2026-09-22",
      "proposed_status": "Assigned",
      "confidence_score": 95,
      "needs_review": false,
      "dependencies": ["Backend User Auth Endpoint v1"],
      "evidence_quote": "Rahul will develop the login module by September 22."
    }
  ],
  "decisions": ["Adopt OAuth2 with JWT for session management"],
  "blockers": ["Auth API is throwing 404 errors"],
  "progress_updates": ["Authentication flow is 50% complete"]
}
"""


def _call_gemini_api(api_key: str, transcript_text: str, reference_date: str) -> Optional[Dict[str, Any]]:
    """Direct HTTP call to Google Gemini 1.5/2.0 API with zero extra package dependencies."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
    prompt = f"{LLM_EXTRACTION_SYSTEM_PROMPT}\n\nReference Date for relative dates: {reference_date}\n\nMeeting Transcript:\n{transcript_text}"

    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"response_mime_type": "application/json", "temperature": 0.1}
    }

    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            candidate_text = data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(candidate_text)
    except Exception as exc:
        logger.warning("Gemini API extraction failed: %s", exc)
        return None


def _call_openai_api(api_key: str, transcript_text: str, reference_date: str) -> Optional[Dict[str, Any]]:
    """Direct HTTP call to OpenAI / compatible endpoint."""
    base_url = os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1")
    url = f"{base_url}/chat/completions"
    model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")

    prompt = f"Reference Date: {reference_date}\n\nTranscript:\n{transcript_text}"
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": LLM_EXTRACTION_SYSTEM_PROMPT},
            {"role": "user", "content": prompt}
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.1,
    }

    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            content = data["choices"][0]["message"]["content"]
            return json.loads(content)
    except Exception as exc:
        logger.warning("OpenAI API extraction failed: %s", exc)
        return None


def extract_meeting_intelligence(
    segments: List[Dict[str, Any]],
    meeting_id: str,
    reference_date: Optional[str] = None,
    force_rule_based: bool = False,
) -> Dict[str, Any]:
    """
    Main extraction interface. Tries LLM if configured, otherwise falls back
    transparently to rule-based extractor. Always conforms to system contracts.
    """
    ref_date = reference_date or "2026-09-17"

    # Always obtain the baseline rule-based extraction
    rule_results = extract_meeting_items(segments, meeting_id, ref_date)

    if force_rule_based:
        return rule_results

    # Check for available LLM API keys
    gemini_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    openai_key = os.environ.get("OPENAI_API_KEY")

    llm_output = None

    if gemini_key or openai_key:
        # Build formatted transcript
        transcript_lines = []
        for s in segments:
            ts = s.get("timestamp") or s.get("start_time", "00:00:00")
            spk = s.get("speaker", "Speaker")
            txt = s.get("text", "")
            transcript_lines.append(f"[{ts}] {spk}: {txt}")
        full_transcript = "\n".join(transcript_lines)

        if gemini_key:
            logger.info("Attempting LLM extraction via Gemini API for meeting %s...", meeting_id)
            llm_output = _call_gemini_api(gemini_key, full_transcript, ref_date)

        if not llm_output and openai_key:
            logger.info("Attempting LLM extraction via OpenAI API for meeting %s...", meeting_id)
            llm_output = _call_openai_api(openai_key, full_transcript, ref_date)

    if not llm_output or not isinstance(llm_output, dict):
        logger.info("Using high-accuracy rule-based extractor for meeting %s.", meeting_id)
        return rule_results

    # Normalize LLM output to match internal pipeline schema
    try:
        extracted_tasks = []
        for idx, t in enumerate(llm_output.get("tasks", [])):
            task_name = t.get("task_name") or f"Action Item {idx+1}"
            owner = t.get("identified_owner") or "Not identified"
            if owner.lower() in ("unknown", "none", "unassigned"):
                owner = "Not identified"

            deadline = t.get("deadline") or "Not specified"
            if deadline.lower() in ("none", "null", "unspecified", "tbd"):
                deadline = "Not specified"
            elif deadline != "Not specified":
                normalized = normalize_deadline(deadline, ref_date)
                if normalized:
                    deadline = normalized

            status = map_to_contract_status(t.get("proposed_status", "Assigned"))
            conf = int(t.get("confidence_score", 85))
            needs_rev = bool(t.get("needs_review", (conf < 75 or owner == "Not identified" or deadline == "Not specified")))

            extracted_tasks.append({
                "task_id": f"task-{idx+1:03d}",
                "matched_existing_task_id": None,
                "match_confidence": 0.0,
                "description": task_name,
                "task_name": task_name,
                "canonical_description": task_name,
                "owner": owner if owner != "Not identified" else None,
                "identified_owner": owner,
                "deadline": deadline if deadline != "Not specified" else None,
                "contract_deadline": deadline,
                "state": status,
                "status": status,
                "proposed_status": status,
                "confidence_score": conf,
                "confidence": conf / 100.0,
                "needs_review": needs_rev,
                "depends_on": t.get("dependencies", []),
                "dependencies": t.get("dependencies", []),
                "meeting_id": meeting_id,
                "evidence_text": t.get("evidence_quote", ""),
                "source_segment_id": f"seg-{idx+1:03d}",
                "uncertain": conf < 75,
                "extracted_by": "LLM_Intelligence_Agent",
            })

        decisions = [
            {"description": d, "meeting_id": meeting_id, "confidence": 0.95} if isinstance(d, str) else d
            for d in llm_output.get("decisions", [])
        ]

        return {
            "tasks": extracted_tasks,
            "decisions": decisions,
            "blockers": llm_output.get("blockers", []),
            "progress_updates": llm_output.get("progress_updates", []),
        }

    except Exception as exc:
        logger.error("Error formatting LLM extraction output: %s. Falling back to rule-based.", exc)
        return rule_results
