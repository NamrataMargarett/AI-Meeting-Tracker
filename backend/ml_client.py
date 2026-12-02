
import os
import httpx

ML_API_URL = os.getenv("ML_API_URL", "http://127.0.0.1:8001")


def process_meeting(payload: dict) -> dict:
    try:
        response = httpx.post(
            f"{ML_API_URL}/ai/meetings/process",
            json=payload,
            timeout=180.0,
        )
        response.raise_for_status()
        return response.json()

    except httpx.HTTPStatusError as exc:
        raise RuntimeError(
            f"ML service returned {exc.response.status_code}: "
            f"{exc.response.text}"
        ) from exc

    except httpx.RequestError as exc:
        raise RuntimeError(
            f"Could not connect to ML service at {ML_API_URL}: {exc}"
        ) from exc


def get_meeting_analysis(meeting_id: str) -> dict:
    try:
        response = httpx.get(
            f"{ML_API_URL}/ai/meetings/{meeting_id}/analysis",
            timeout=60.0,
        )
        response.raise_for_status()
        return response.json()

    except httpx.HTTPStatusError as exc:
        raise RuntimeError(
            f"ML service returned {exc.response.status_code}: "
            f"{exc.response.text}"
        ) from exc

    except httpx.RequestError as exc:
        raise RuntimeError(
            f"Could not connect to ML service at {ML_API_URL}: {exc}"
        ) from exc
