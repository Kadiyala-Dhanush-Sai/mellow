# Mellow

> *"A little space for everything you feel."*

An experimental, calm, emotion-aware agentic AI wellness prototype built with **React**, **TypeScript**, **Tailwind CSS**, **FastAPI**, **LangGraph**, and **Google Gemini (`gemini-3.5-flash-lite`)**.

> **Important Notice:** Mellow is a development prototype for **fictional scenarios and consenting adult testers**. It is **not** a therapist, medical service, clinical tool, or crisis service, and is **not** cleared for public deployment or use by minors.

---

## Highlights
- **Sanctuary Home:** Time-based greeting, GPU-composited breathing `AmbientOrb`, expressive multi-select `MoodSelector` (10 moods + skip + reset), warm cream light theme & quiet dusk dark theme, `Fraunces` + `Plus Jakarta Sans` typography, and `Full` / `Gentle` / `Reduced` motion controls.
- **Emotion-Aware Companion:** Warm, listening-first conversations in **English**, **Telugu script**, **Roman Telugu**, and **mixed-language** inputs with structured emotional hypotheses (`uncertain` / `possible` / `user_confirmed` — zero uncalibrated numeric confidence scores), confirmation/dismiss/correction controls, and explicit **Live AI / Demo Mode** separation (never silently falling back on API failure).
- **Layered Safety Architecture:** Deterministic multilingual screening + contextual multi-turn risk assessment + fail-closed safety handling + independent output validation + verified Government of India support resources (**Tele-MANAS `14416` / `1-800-891-4416`**, **ERSS `112`**, **Women Helpline `181`**).
- **Agentic Tools & Fixed Activity Registry:** 11 strongly typed allowlisted tools, strict Pydantic validation, URL/path/shell rejection, bounded execution limits/timeouts, and consent-before-launch cards with optional ephemeral feedback.
- **Music Sanctuary & Ambient Soundscapes:** Curated Telugu/Hindi/English discovery links (zero invented video IDs, zero autoplay) plus a 5-layer procedural **Web Audio API** mixer (Rain, Ocean waves, Forest ambience, Gentle instrumental, White noise).
- **Calm Space:** Guided breathing (no breath-holding), interactive 5–4–3–2–1 grounding, gentle visual drift, gentle muscle release, and quiet reflection timer.
- **Play Space:** 7 genuinely functional, non-competitive mini-games (Bubble popping, Colour matching with accessible symbols, Memory cards, Free drawing canvas, Virtual garden, Guaranteed-solvable sliding puzzle, Symmetrical pattern maker) — zero scores, streaks, timers, or ads.
- **Private Journal & Privacy Centre:** Local-first IndexedDB notebook with shared-device privacy warning, temporary unsaved writing, EN/TE/Roman TE guided prompts, local search/export, **consent-gated AI reflection** (selected text only, zero server persistence), personalization preferences, and complete client+session deletion.

---

## Architecture & LangGraph Workflow

```mermaid
flowchart TD
    S([START]) --> N1[1. load_session_context]
    N1 --> N2[2. validate_incoming_message]
    N2 --> N3[3. deterministic_safety_screen]
    N3 --> N4[4. contextual_safety_assess]
    N4 -->|moderate / high / critical or injection| N5[5. route_safety_response]
    N4 -->|safe turn| N6[6. generate_companion_response]
    N6 --> N7[7. decide_tool_route]
    N7 -->|activity / human_support| N8[8. execute_allowlisted_tools]
    N7 -->|none| N10[10. validate_output]
    N8 --> N9[9. validate_tool_outputs]
    N9 --> N10
    N5 --> N10
    N10 --> N11[11. update_conversation_history]
    N11 --> N12[12. build_api_response]
    N12 --> E([END])
```

---

## Local Setup

### Prerequisites
- Python **3.11+** and [`uv`](https://docs.astral.sh/uv/)
- Node.js **18+** and `npm`

### 1. Backend (`FastAPI` + `uv`)
```bash
cd backend
cp .env.example .env   # Optional: add GEMINI_API_KEY for Live AI mode
uv sync --extra dev --frozen
.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
API docs (Swagger UI): `http://127.0.0.1:8000/docs`

### 2. Frontend (`React` + `Vite`)
```bash
cd frontend
npm install
npm run dev
```
Open: `http://localhost:5173`

### 3. Environment Variables (`backend/.env`)
| Variable | Default | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | *(empty)* | Server-side key for Live AI mode (never commit or expose) |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Configurable Gemini model ID |
| `MELLOW_DEMO_MODE` | `true` | Default mode (`true` = deterministic Demo Mode; `false` = Live AI) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `SESSION_TTL_SECONDS` | `3600` | Ephemeral session lifetime |
| `RATE_LIMIT_PER_MINUTE` | `30` | Sliding-window rate limit per client |

---

## Verification & Testing
```bash
# Backend
cd backend && .venv/bin/pytest -v && .venv/bin/ruff check .

# Frontend
cd frontend && npm test && npx tsc --noEmit && npm run build
```

Latest verified suite: **55/55 backend pytest**, **Ruff clean**, **14/14 frontend Vitest**, **0 TypeScript errors**, **0 production npm vulnerabilities**.

---

## Documentation
- [API Reference](docs/API.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Safety Evaluation](docs/SAFETY_EVALUATION.md)
- [Security Review](docs/SECURITY_REVIEW.md)
- [Privacy & Data Lifecycle](docs/PRIVACY_AND_DATA.md)
- [Performance Report](docs/PERFORMANCE_REPORT.md)
- [Audio & Licenses](docs/AUDIO_AND_LICENSES.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Deployment Readiness](docs/DEPLOYMENT_READINESS.md)
- [Project Status](PROJECT_STATUS.md)

---

## Known Limitations
- In-memory sessions and rate limits reset on server restart (single-process prototype).
- Browser-local IndexedDB journal entries are **unencrypted**.
- Curated music entries link externally to YouTube discovery searches (zero inline embeds/autoplay).
- Mellow cannot delete excerpts already transmitted to Google Gemini when Live AI mode is used.
- Not clinically validated, not a medical service, and not approved for public deployment or minors.
