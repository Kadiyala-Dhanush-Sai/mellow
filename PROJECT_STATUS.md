# Mellow — Project Status

> *"A little space for everything you feel."*

## Current Phase
- **Phase 6: Private Journal, Personalization, Consent-Gated AI Reflection & Privacy Centre** — **Complete** and verified across automated tests, live Gemini reflection, and 4-viewport browser checks. Awaiting explicit approval before starting Phase 7.

## Completed Phases
- **Phase 1 (commit `a04219e`):** Project scaffolding, independent Git repo, design system, Sanctuary Home, GPU-composited `AmbientOrb`, expressive `MoodSelector`.
- **Phase 2 (commit `475fc68`):** Modular FastAPI backend, ephemeral `secrets.token_urlsafe` sessions, TTL/deletion, rate limiter, LangGraph workflow, layered safety architecture, explicit Demo Mode.
- **Phase 3 (commit `6f79406`):** Live Gemini (`gemini-3.5-flash-lite`) verification, structured emotional understanding (`uncertain`/`possible`/`user_confirmed`, no numeric scores), Companion UI, typed API client, safety-support UI.
- **Phase 4 (commit `389881c`):** Live Gemini tool-calling check, fixed activity registry, 11 allowlisted tools, 12-node LangGraph workflow, consent-before-launch UI, optional ephemeral feedback.
- **Phase 5 (commit `0fab827`):** Removed KIRAN helpline (PIB PRID=2006265), retained verified Tele-MANAS (`14416` / `1-800-891-4416`), built Music Sanctuary + procedural Web Audio ambient mixer, Calm Space (5 tabs), Play Space (all 7 non-competitive mini-games), lazy-loaded routes, and audio attribution doc.
- **Phase 6 (Complete):**
  - **Phase 5 Regression Polish:** Relabelled YouTube links honestly as **Discovery link (YouTube)**; added real game-mechanics tests (bubble popping + virtual garden planting) alongside solvable puzzle invariant.
  - **Local-First Private Journal:** Built [journalDb.ts](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/storage/journalDb.ts) (versioned IndexedDB, zero server DB), [journalPrompts.ts](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/data/journalPrompts.ts) (8 categories across EN/TE/Roman TE), and [JournalView.tsx](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/components/journal/JournalView.tsx) (shared-device warning, temporary unsaved writing, create/edit/delete/search/export, destructive confirmations, XSS-safe rendering).
  - **Consent-Gated AI Reflection:** Added `POST /api/v1/journal/reflect` ([journal.py](file:///home/harry/Documents/AI%20&ML/Mellow/backend/app/routers/journal.py)) enforcing `explicit_consent: true`, selected-text-only transmission, layered safety + output validation, explicit Live AI / Demo Mode separation, zero server persistence (`stored_on_server: false`), and zero logging.
  - **Personalization & Privacy Centre:** Built [preferences.ts](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/storage/preferences.ts) and [PrivacyAndPrefsView.tsx](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/components/settings/PrivacyAndPrefsView.tsx) (language, animation intensity, volume, support style, sound toggle, reset, export, delete journal, delete all Mellow browser-local data).
  - **Registry Integration:** Marked `journal_free_write` as `available` in both backend and frontend trusted registries.
  - **Documentation:** Added [PRIVACY_AND_DATA.md](file:///home/harry/Documents/AI%20&ML/Mellow/docs/PRIVACY_AND_DATA.md) and updated [API.md](file:///home/harry/Documents/AI%20&ML/Mellow/docs/API.md).

## Verification Results (Phase 6)
- **Live Gemini journal reflection (`gemini-3.5-flash-lite`):** **PASS** (`200 OK`, `is_demo: false`, `stored_on_server: false`, `safety_route: standard`).
- **Backend tests (`pytest -v`):** **48/48 passed** (7.00s).
- **Backend lint (`ruff check .`):** All checks passed.
- **Frontend tests (`vitest run`):** **14/14 passed** across 5 files (16.78s).
- **TypeScript (`tsc --noEmit`):** 0 errors.
- **Production build (`npm run build`):** Passed in 7.13s with lazy chunks (`journalDb` 2.08 kB, `ambientEngine` 5.71 kB, `PrivacyAndPrefsView` 10.78 kB, `MusicSanctuaryView` 13.07 kB, `CalmSpaceView` 14.21 kB, `JournalView` 23.33 kB, `PlaySpaceView` 24.86 kB, main bundle 354.24 kB).
- **Browser verification (`http://localhost:5173`):** Zero console errors, zero horizontal overflow across `1440×900`, `1366×768`, `768×1024`, and `390×844`. Verified shared-device notice, EN/TE/Roman TE guided prompts, local save/browse/clear, consent-gated AI reflection (button disabled until checkbox ticked), and Preferences & Privacy Centre.

## Pending Tasks
- [ ] **Phase 7:** Comprehensive safety evaluation across EN/TE/Roman TE, spelling variations, indirect distress & mixed-language cases, documentation, final regression sweep.

## Known Limitations (Phase 6)
- Browser-local IndexedDB storage is unencrypted and accessible to anyone sharing the unlocked browser profile.
- Mellow cannot delete excerpts previously transmitted to external AI providers (Live AI mode).
- `MELLOW_DEMO_MODE=true` remains the default unless the user explicitly switches to `Live AI`.
