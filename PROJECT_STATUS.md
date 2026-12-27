# Mellow — Project Status

> *"A little space for everything you feel."*

## Current Phase
- **Phase 5: Music Sanctuary, Ambient Soundscapes, Calm Space & Seven Non-Competitive Mini-Games** — **Complete** and verified (including mandatory KIRAN helpline removal). Awaiting explicit approval before starting Phase 6.

## Completed Phases
- **Phase 1 (commit `a04219e`):** Project scaffolding, independent Git repo, design system, Sanctuary Home, GPU-composited `AmbientOrb`, expressive `MoodSelector`.
- **Phase 2 (commit `475fc68`):** Modular FastAPI backend, ephemeral `secrets.token_urlsafe` sessions, TTL/deletion, rate limiter, LangGraph workflow, layered safety architecture, explicit Demo Mode.
- **Phase 3 (commit `6f79406`):** Live Gemini (`gemini-3.5-flash-lite`) verification, structured emotional understanding (`uncertain`/`possible`/`user_confirmed`, no numeric scores), Companion UI, typed API client, safety-support UI.
- **Phase 4 (commit `389881c`):** Live Gemini tool-calling check, fixed activity registry, 11 allowlisted tools, 12-node LangGraph workflow, consent-before-launch UI, optional ephemeral feedback.
- **Phase 5 (Complete):**
  - **Mandatory Safety Correction (2026-12-27):** Removed **KIRAN (`1800-599-0019`)** as an independently active helpline following the Government of India's February 2024 merger/phase-out announcement (`https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2006265&lang=2&reg=48`). Retained verified **Tele-MANAS (`14416` / `1-800-891-4416`, `https://telemanas.mohfw.gov.in/`)**, **ERSS (`112`)**, **Women Helpline (`181`)**, and `https://findahelpline.com/`.
  - **Music Sanctuary & Ambient Soundscapes (`5A`):** Built [MusicSanctuaryView.tsx](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/components/music/MusicSanctuaryView.tsx), curated Telugu/Hindi/English catalogue ([musicCatalogue.ts](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/data/musicCatalogue.ts) — zero invented video IDs, zero copyrighted downloads), and original procedural Web Audio engine ([ambientEngine.ts](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/audio/ambientEngine.ts)) with Rain, Ocean waves, Forest ambience, Gentle instrumental, and White noise, master/layer volumes, fade-in/out, timer, stop-all, and cleanup.
  - **Calm Space (`5B`):** Built [CalmSpaceView.tsx](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/components/calm/CalmSpaceView.tsx) with Guided breathing (natural pace, no breath-holding, reduced-motion option), 5–4–3–2–1 Grounding, Gentle visual drift, Gentle muscle release (with skip/pain note), and Quiet reflection timer (optional gentle chime).
  - **Play Space (`5C`):** Built [PlaySpaceView.tsx](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/components/play/PlaySpaceView.tsx) with all 7 genuinely functional, non-competitive mini-games: Bubble popping, Colour matching (accessible symbols), Memory cards, Free drawing canvas (undo/redo/local PNG export), Virtual garden (zero plant death/streaks), Simple sliding puzzle (guaranteed solvable), and Symmetrical pattern maker (local PNG export).
  - **Lazy-Loaded Integration (`5D`):** Code-split Music (`13.03 kB`), Calm (`14.21 kB`), Play (`25.20 kB`), and Ambient engine (`5.71 kB`) via `React.lazy` + `Suspense`. Kept `CompanionView` mounted via CSS `hidden` so conversations stay intact when visiting activities. Updated backend & frontend registries so implemented activities are marked `available` and Journal remains `coming_phase_6`.
  - **Audio Licensing Doc:** Added [AUDIO_AND_LICENSES.md](file:///home/harry/Documents/AI%20&ML/Mellow/docs/AUDIO_AND_LICENSES.md).

## Verification Results (Phase 5)
- **Backend tests (`pytest -v`):** **43/43 passed** (5.57s) — including explicit `test_kiran_removed_and_tele_manas_retained`.
- **Backend lint (`ruff check .`):** All checks passed.
- **Frontend tests (`vitest run`):** **12/12 passed** across 4 test files (11.17s).
- **TypeScript (`tsc --noEmit`):** 0 errors.
- **Production build (`npm run build`):** Passed in 5.31s with lazy chunks (`ambientEngine` 5.71 kB, `MusicSanctuaryView` 13.03 kB, `CalmSpaceView` 14.21 kB, `PlaySpaceView` 25.20 kB, main bundle 352.13 kB).
- **Browser verification (`http://localhost:5173`):** Zero JS console errors, zero horizontal overflow across `1440×900`, `1366×768`, `768×1024`, and `390×844`. Verified all 5 ambient layers + zero autoplay, Telugu/Hindi/English filtering, Calm Space 5 tabs + breathing toggle, all 7 mini-games, and dark mode crisis card showing Tele-MANAS (`14416`) & ERSS (`112`) with **no KIRAN / `1800-599-0019`**.

## Pending Tasks
- [ ] **Phase 6:** Private journal (browser-local by default, shared-device privacy warning, consent-gated AI reflection), personalization, full server+client deletion.
- [ ] **Phase 7:** Comprehensive safety evaluation across EN/TE/Roman TE, spelling variations, indirect distress & mixed-language cases, documentation, final regression sweep.

## Known Limitations (Phase 5)
- Curated music entries link externally to legitimate YouTube search results rather than inline third-party embeds, avoiding invented video IDs, broken embeds, and third-party tracking inside Mellow.
- Ambient soundscapes are procedurally generated via Web Audio API; audio starts only after explicit user interaction.
- Private journaling remains an honest `Coming in Phase 6` preview dialog.
