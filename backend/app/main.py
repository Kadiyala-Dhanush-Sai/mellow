"""Minimal Phase 1 FastAPI backend skeleton for Mellow.

Full conversational AI, layered safety gates, and agentic tools will be implemented in Phases 2–4.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Mellow API",
    version="0.1.0",
    description="Emotion-aware agentic AI wellness prototype — Phase 1 skeleton.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type", "Authorization", "X-Session-Token"],
)


@app.get("/api/v1/health")
async def health() -> dict[str, str | bool]:
    """Non-sensitive liveness endpoint for Phase 1."""
    return {
        "status": "ok",
        "phase": "1",
        "service": "mellow-backend",
        "ai_enabled": False,
        "message": "Phase 1 skeleton running. Conversational AI arrives in Phase 2.",
    }
