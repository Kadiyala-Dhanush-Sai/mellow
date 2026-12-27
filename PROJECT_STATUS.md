# Mellow — Project Status

> *"A little space for everything you feel."*

## Current Phase
- **Phase 1: Project setup and premium frontend** — **Complete** and verified across automated tests, linting, production build, backend health check, and 4 browser viewports (`1440×900`, `1366×768`, `768×1024`, `390×844`). Awaiting explicit approval to start Phase 2.

## Completed Tasks (Phase 1)
- [x] Isolated Mellow in its own independent Git repository at `/home/harry/Documents/AI &ML/Mellow` (branch `main`), leaving the parent VERITY repository untouched.
- [x] Recreated `backend/.venv` at the workspace path using `uv sync --extra dev --frozen` (preserving `pyproject.toml`, `uv.lock`, and env templates).
- [x] Created project scaffolding (`frontend/`, `backend/`, `docs/`, `.gitignore`) and minimal FastAPI skeleton (`backend/app/main.py`) with non-sensitive `GET /api/v1/health`.
- [x] Configured `backend/.env.example` with `GEMINI_MODEL=gemini-3.5-flash-lite` (preferred candidate once verified against configured API) and explicit `MELLOW_DEMO_MODE=true`.
- [x] Built and refined Mellow design system: warm cream light theme, quiet dusk dark theme, muted sage/lavender/peach accents, `Fraunces` + `Plus Jakarta Sans`, improved WCAG-aware secondary text contrast (`--text-subtle` raised to `#b6ab9d` in dark mode and `#665e53` in light mode).
- [x] Refined Sanctuary Home spacing and above-the-fold layout so the greeting, ambient orb, all 10 mood buttons, and skip action fit comfortably within standard desktop (`1440×900`), laptop (`1366×768`), and mobile (`390×844`) viewports.
- [x] Refactored `AmbientOrb` animations from `borderRadius`/Framer loops to GPU-composited CSS `transform`/`opacity` keyframes for fluid organic motion at low CPU usage, with mood-reactive palettes in both light and dark modes.
- [x] Enhanced `MoodSelector` with subtle tone-tinted Lucide icons, expressive selected ring/glow states, animated checkmark transitions, and gentle spring micro-interactions.
- [x] Hardened sticky navigation clearance (`scroll-padding-top: 5rem`, `scroll-mt-20` on `#main-content`) and badge wrapping (`whitespace-nowrap shrink-0` on `Phase 1 Preview`).
- [x] Implemented accessibility controls: skip link, keyboard focus rings, ARIA labels/states, `prefers-reduced-motion` detection, Escape-to-close preview dialogs, and manual animation intensity toggle (`Full` / `Gentle` / `Reduced`).
- [x] Added transparent AI disclosure footer (prototype for fictional scenarios & consenting adult testers; not a therapist or medical service).

## Verification Results (Phase 1)
- **Frontend unit tests (`vitest run`):** 1 test file passed, 5/5 tests passed (8.31s).
- **TypeScript check (`tsc --noEmit`):** 0 errors.
- **Production build (`npm run build`):** Passed (`dist/index.html` 0.94 kB, CSS 28.88 kB, JS 308.26 kB).
- **Backend tests (`pytest -v`):** 1/1 passed (0.42s).
- **Backend lint (`ruff check .`):** All checks passed.
- **Health endpoint (`GET http://127.0.0.1:8000/api/v1/health`):** HTTP 200 OK (`{"status":"ok","phase":"1","service":"mellow-backend","ai_enabled":false,...}`).
- **Browser verification (`http://localhost:5173`):** Zero console errors, zero horizontal overflow across `1440×900`, `1366×768`, `768×1024`, and `390×844`. Verified light/dark themes, mood multi-select/deselect/skip/reset, sticky nav clearance, Escape-key closing of Phase Preview dialogs, animation intensity cycling (`gentle` → `full` → `reduced` → `gentle`), and mobile bottom dock clearance.

## Pending Tasks
- [ ] **Phase 2:** Conversational AI backend (cryptographically secure session credentials, session ownership, rate limiting, layered safety architecture, Gemini integration with no silent fallback to Demo Mode, explicit Demo Mode toggle).
- [ ] **Phase 3:** Structured emotional understanding (`uncertain` / `possible` / `user_confirmed` labels — no uncalibrated numeric scores), English / Telugu / Roman Telugu support, Companion UI.
- [ ] **Phase 4:** Fixed frontend activity registry, allowlisted backend tools, strictly typed parameters, consent-before-launch UX, feedback loop.
- [ ] **Phase 5:** Music & ambient soundscapes (verified links, zero autoplay), Calm space, 7 non-competitive mini-games.
- [ ] **Phase 6:** Private journal (browser-local by default, shared-device privacy warning, consent-gated AI reflection), personalization, full server+client deletion.
- [ ] **Phase 7:** Safety evaluation across EN/TE/Roman TE, spelling variations, indirect distress & mixed-language cases, documentation, final regression sweep.

## Approved Architectural Corrections
1. **Git Isolation:** Mellow resides in its own independent Git repository at `/home/harry/Documents/AI &ML/Mellow`, separate from the parent VERITY repository.
2. **Gemini Model & Error Handling:** `GEMINI_MODEL` stays configurable via `.env`; prefer `gemini-3.5-flash-lite` once verified via API. Live AI failures must never silently fall back to Demo Mode — surface the error clearly and offer Demo Mode as an explicit user choice.
3. **Layered Safety Architecture:** Combine deterministic rules, context-aware assessment, conversation context, independent output validation, conservative escalation on uncertainty, and verified region-appropriate human support resources. Replace unsafe responses with safe supportive alternatives. Apply equivalent checks to Demo Mode and journal reflection.
4. **Emotion Estimation:** No uncalibrated numeric confidence scores; use `uncertain`, `possible`, and `user_confirmed`. Only the user confirms their emotions.
5. **Secure Activity Registry:** Fixed frontend registry; agent outputs validated activity IDs + strictly typed parameters; never arbitrary LLM URLs/routes/commands; user consent required before launch.
6. **Privacy & Sessions:** Cryptographically secure session credentials with ownership checks, ephemeral conversations, optional journal persistence with shared-device risk notice, complete deletion across server + client, no sensitive content in logs/analytics.

## Known Limitations (Phase 1)
- Unfinished features (Companion, Music, Calm space, Mini-games, Journal) intentionally display an honest "Coming in Phase X" preview dialog instead of fake interactive controls.
- Mood check-in selections live only in memory for the current browser tab session.
- `GEMINI_API_KEY` is not configured in Phase 1; conversational AI endpoints and live model verification begin in Phase 2.
- Initial theme follows system `prefers-color-scheme` when no saved preference exists in `localStorage`.
