# Mellow — Project Status

> *"A little space for everything you feel."*

## Current Phase
- **Phase 2: Conversational AI backend** — **Complete** (with live Gemini API verification pending until `GEMINI_API_KEY` is configured). Awaiting explicit approval before starting Phase 3.

## Completed Phases
- **Phase 1 (Complete — commit `a04219e`):** Project scaffolding, independent Git repository at `/home/harry/Documents/AI &ML/Mellow`, warm cream / quiet dusk design system, responsive Sanctuary Home, GPU-composited `AmbientOrb`, expressive `MoodSelector`, accessibility controls, and honest preview dialogs.
- **Phase 2 (Complete):**
  - Environment-based configuration (`backend/app/config.py`) with `GEMINI_MODEL=gemini-3.5-flash-lite` configurable via `.env`.
  - Strict Pydantic v2 request/response schemas (`backend/app/models/schemas.py`).
  - Isolated ephemeral in-memory session store (`backend/app/services/sessions.py`) with `secrets.token_urlsafe` credentials, SHA-256 token hashes, `hmac.compare_digest` verification, TTL expiry, bounded history, mode isolation (`demo` vs `live`), deletion, and zero sensitive message logging.
  - Sliding-window rate limiter (`backend/app/services/rate_limiter.py`).
  - Explicit 9-node LangGraph `StateGraph` workflow (`backend/app/agent/graph.py`).
  - Layered safety architecture across English, Telugu script, Roman Telugu, and mixed-language inputs:
    - Deterministic screening (`backend/app/safety/deterministic.py`)
    - Contextual risk assessment (`backend/app/safety/contextual.py`) — fail-closed, cannot downgrade high/critical deterministic findings
    - Independent output validator (`backend/app/safety/output_validator.py`) — replaces unsafe content / unverified helpline numbers
    - Verified Government of India support resources (`backend/app/data/support_resources.py`): Tele-MANAS (`14416` / `1-800-891-4416`), KIRAN (`1800-599-0019`), ERSS (`112`), Women Helpline (`181`), plus `https://findahelpline.com/`.
  - `langchain-google-genai` wrapper (`backend/app/services/gemini.py`) with request timeout, bounded transient retries, clean error mapping, response validation, and **no silent fallback to Demo Mode**.
  - Clearly labelled deterministic Demo Mode (`backend/app/services/demo.py`) passing through identical safety screening and output validation.
  - FastAPI endpoints (`POST /api/v1/sessions`, `POST /api/v1/chat`, `DELETE /api/v1/sessions/{session_id}`, `GET /api/v1/health`) and safe exception handlers.
  - API documentation (`docs/API.md`).

## Verification Results (Phase 2)
- **Backend tests (`pytest -v`):** 28/28 passed.
- **Backend lint (`ruff check .`):** All checks passed.
- **Frontend regression (`npm test`, `npm run build`):** Vitest 5/5 passed (8.99s); Vite production build passed (4.83s).
- **Live HTTP verification (`http://127.0.0.1:8000`):** Verified `health`, `POST /api/v1/sessions`, `POST /api/v1/chat` (normal + crisis routing), `DELETE /api/v1/sessions/{id}`.

## Pending Tasks
- [ ] Configure `GEMINI_API_KEY` locally in `backend/.env` to verify live `gemini-3.5-flash-lite` API availability.
- [ ] **Phase 3:** Structured emotional understanding (`uncertain` / `possible` / `user_confirmed` labels — no uncalibrated numeric scores), English / Telugu / Roman Telugu Companion UI.
- [ ] **Phase 4:** Fixed frontend activity registry, allowlisted backend tools, strictly typed parameters, consent-before-launch UX, feedback loop.
- [ ] **Phase 5:** Music & ambient soundscapes (verified links, zero autoplay), Calm space, 7 non-competitive mini-games.
- [ ] **Phase 6:** Private journal (browser-local by default, shared-device privacy warning, consent-gated AI reflection), personalization, full server+client deletion.
- [ ] **Phase 7:** Safety evaluation across EN/TE/Roman TE, spelling variations, indirect distress & mixed-language cases, documentation, final regression sweep.

## Approved Architectural Corrections
1. **Git Isolation:** Independent repository at `/home/harry/Documents/AI &ML/Mellow`.
2. **Gemini Model & Error Handling:** `GEMINI_MODEL` stays configurable via `.env`; live AI failures never silently fall back to Demo Mode.
3. **Layered Safety Architecture:** Deterministic + contextual + output validation + verified human support resources; fail-closed on safety assessment errors; equivalent checks in Demo Mode.
4. **Emotion Estimation:** No uncalibrated numeric confidence scores; reserved for Phase 3 (`uncertain`, `possible`, `user_confirmed`).
5. **Secure Activity Registry:** Fixed frontend registry; consent required before launch (Phase 4).
6. **Privacy & Sessions:** Cryptographically secure credentials, ownership validation, ephemeral memory, complete deletion, zero sensitive content in logs.

## Known Limitations (Phase 2)
- `backend/.env` / `GEMINI_API_KEY` is not configured in this environment, so live Gemini API calls are verified using deterministic mocked models; live provider verification remains pending.
- In-memory session store and rate limiter reset on server restart and are single-process (appropriate for prototype development).
- Phase 2 safety evaluation uses deterministic/unit test cases; broader adversarial evaluation is scheduled for Phase 7.
- Companion frontend UI, structured emotion estimation, activity tools, music, mini-games, and journaling are intentionally deferred to Phases 3–6.
