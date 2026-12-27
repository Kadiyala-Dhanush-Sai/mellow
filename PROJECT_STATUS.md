# Mellow — Project Status

> *"A little space for everything you feel."*

## Current Phase
- **Phase 3: Structured emotional understanding & Companion UI** — **Complete** (including live Gemini API verification against `gemini-3.5-flash-lite`). Awaiting explicit approval before starting Phase 4.

## Completed Phases
- **Phase 1 (commit `a04219e`):** Project scaffolding, independent Git repo at `/home/harry/Documents/AI &ML/Mellow`, warm cream / quiet dusk design system, responsive Sanctuary Home, GPU-composited `AmbientOrb`, expressive `MoodSelector`, accessibility controls.
- **Phase 2 (commit `475fc68`):** Modular FastAPI backend, ephemeral `secrets.token_urlsafe` sessions, TTL & deletion, sliding-window rate limiter, 9-node LangGraph `StateGraph`, layered safety architecture (EN/TE/Roman TE + verified India support resources), explicit Demo Mode, and zero sensitive logging.
- **Phase 3 (Complete):**
  - **Live Gemini Verification:** Confirmed `GEMINI_API_KEY` is configured in `backend/.env` (never displayed or committed) and verified `gemini-3.5-flash-lite` responds cleanly for English, Roman Telugu, Telugu script, and native `with_structured_output`. Removed `temperature=0.6` after observing the model's fixed-sampling default warning.
  - **Structured Emotional Understanding:** Extended schemas (`message`, `possible_emotions`, `emotional_intensity`, `possible_trigger`, `needs_confirmation`, `conversation_strategy`, `suggested_actions`, `safety_route`) with **zero numeric confidence scores**. Enforced `uncertain` / `possible` / `user_confirmed` certainty labels; only explicit user confirmation (Home check-in or `POST /api/v1/sessions/{id}/emotions`) can produce `user_confirmed`.
  - **Emotional Context & Strategies:** Supports multiple simultaneous emotions, confirmation, dismissal, correction, trigger hypotheses, anti-repetition tracking (`asked_confirmations`), and controlled strategies overridden by safety routing.
  - **Companion UI & API Client:** Replaced the Companion preview modal with a full, peaceful conversation interface (`CompanionView`, `EmotionChips`, `SupportResourceCard`), typed `fetch` API client with cancellation, retry, session expiry handling, explicit `Demo Mode` / `Live AI` toggle, `Let's talk` Home integration, `End & delete`, and verified human-support cards clearly separating Emergency (`112`) from 24/7 confidential lines (`14416`, `1800-599-0019`, `181`).

## Verification Results (Phase 3)
- **Live Gemini (`gemini-3.5-flash-lite`):** English OK, Roman Telugu OK, Telugu script OK, `with_structured_output` OK.
- **Backend tests (`pytest -v`):** 32/32 passed (6.45s).
- **Backend lint (`ruff check .`):** All checks passed.
- **Frontend tests (`vitest run`):** 7/7 passed across 2 test files (8.03s).
- **TypeScript (`tsc --noEmit`):** 0 errors.
- **Production build (`npm run build`):** Passed cleanly.
- **Browser verification (`http://localhost:5173`):** Zero console errors, zero horizontal overflow across `1440×900`, `1366×768`, `768×1024`, and `390×844`. Verified Home → Companion handoff, Demo Mode badge, emotion confirmation & correction, Roman Telugu conversation, dark mode safety-support UI (`112` / `14416` / `1800-599-0019`, zero emotion chips), and `End & delete`.

## Pending Tasks
- [ ] **Phase 4:** Fixed frontend activity registry, allowlisted backend tools, strictly typed parameters, consent-before-launch UX, feedback loop.
- [ ] **Phase 5:** Music & ambient soundscapes (verified links, zero autoplay), Calm space, 7 non-competitive mini-games.
- [ ] **Phase 6:** Private journal (browser-local by default, shared-device privacy warning, consent-gated AI reflection), personalization, full server+client deletion.
- [ ] **Phase 7:** Safety evaluation across EN/TE/Roman TE, spelling variations, indirect distress & mixed-language cases, documentation, final regression sweep.

## Known Limitations (Phase 3)
- `MELLOW_DEMO_MODE=true` remains the default in `backend/.env`; users can explicitly switch to `Live AI` inside Companion.
- Sessions and rate limits are in-memory and reset on server restart (prototype design).
- Suggested actions remain empty or informational until the Phase 4 fixed activity registry is approved.
- Music, Calm space, Mini-games, and Journal remain honest preview dialogs for Phases 5–6.
