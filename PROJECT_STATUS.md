# Mellow — Project Status

> *"A little space for everything you feel."*

## Current Phase
- **Phase 4: Agentic tools, secure activity registry & consent-based recommendations** — **Complete** and verified across automated tests, live Gemini tool-calling compatibility check, authoritative helpline re-verification, and 4-viewport browser verification. Awaiting explicit approval before starting Phase 5.

## Completed Phases
- **Phase 1 (commit `a04219e`):** Project scaffolding, independent Git repo, design system, Sanctuary Home, GPU-composited `AmbientOrb`, expressive `MoodSelector`.
- **Phase 2 (commit `475fc68`):** Modular FastAPI backend, ephemeral `secrets.token_urlsafe` sessions, TTL/deletion, rate limiter, 9-node LangGraph `StateGraph`, layered safety architecture (EN/TE/Roman TE + verified India support resources), explicit Demo Mode.
- **Phase 3 (commit `6f79406`):** Live Gemini (`gemini-3.5-flash-lite`) verification, structured emotional understanding (`uncertain`/`possible`/`user_confirmed`, no numeric scores), anti-repetition tracking, Companion UI, typed API client, safety-support UI.
- **Phase 4 (Complete):**
  - **Live Gemini Tool Calling Decision:** Verified `bind_tools` works on `gemini-3.5-flash-lite` (returns `tool_calls` with `content=""`). Because tool calls and structured text output cannot be reliably combined in a single invocation, tool selection/execution and structured response generation remain **separate bounded LangGraph nodes**.
  - **Fixed Activity Registry:** Created canonical backend ([activity_registry.py](file:///home/harry/Documents/AI%20&ML/Mellow/backend/app/data/activity_registry.py)) and frontend ([activityRegistry.ts](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/data/activityRegistry.ts)) registries with 12 stable IDs, zero arbitrary LLM URLs, and honest `coming_phase_5` / `coming_phase_6` statuses.
  - **11 Allowlisted Tools & Runner:** Implemented all 11 strongly typed tools in [tools.py](file:///home/harry/Documents/AI%20&ML/Mellow/backend/app/agent/tools.py) with strict argument validation, URL/path/shell rejection, bounded execution count (3/turn) and timeouts (3s). `collect_activity_feedback` is blocked from autonomous LLM calls. `estimate_emotion` reuses existing session emotional context (zero redundant LLM call).
  - **12-Node LangGraph Workflow:** Extended [graph.py](file:///home/harry/Documents/AI%20&ML/Mellow/backend/app/agent/graph.py) with `decide_tool_route`, `execute_allowlisted_tools`, and `validate_tool_outputs`. Safety assessment precedes tool selection; final output validation runs after tool execution; serious distress suppresses all entertainment recommendations.
  - **Authoritative Helpline Re-verification:** Re-confirmed active 2026 Government of India helplines — Tele-MANAS (`14416` / `1-800-891-4416`) and KIRAN (`1800-599-0019`), plus ERSS (`112`) and Women Helpline (`181`).
  - **Consent-Before-Launch UI & Feedback:** Built [ActivityRecommendationList.tsx](file:///home/harry/Documents/AI%20&ML/Mellow/frontend/src/components/companion/ActivityRecommendationList.tsx) with **Start activity** / **No thanks** / **Choose another option**, honest Phase 5/6 badges, and optional ephemeral feedback (`Helped a little`, `Helped a lot`, `Didn't help`, `Prefer not to answer`). Zero auto-launch, autoplay, scores, or streaks.

## Verification Results (Phase 4)
- **Live Gemini tool calling (`gemini-3.5-flash-lite`):** **PASS** (`select_breathing_exercise` returned valid `tool_calls`).
- **Backend tests (`pytest -v`):** **42/42 passed** (5.56s).
- **Backend lint (`ruff check .`):** All checks passed.
- **Frontend tests (`vitest run`):** **8/8 passed** across 3 files (8.86s).
- **TypeScript (`tsc --noEmit`):** 0 errors.
- **Production build (`npm run build`):** Passed in 6.13s.
- **Browser verification (`http://localhost:5173`):** Zero console errors and zero horizontal overflow across `1440×900`, `1366×768`, `768×1024`, and `390×844`. Verified breathing card before consent, consent reveal + feedback (`Helped a little`), unavailable Phase 5/6 badges, declined state, and dark mode crisis suppression (`112` / `14416` / `1800-599-0019`, zero entertainment cards).

## Pending Tasks
- [ ] **Phase 5:** Music & ambient soundscapes (verified links, zero autoplay), Calm space, 7 non-competitive mini-games.
- [ ] **Phase 6:** Private journal (browser-local by default, shared-device privacy warning, consent-gated AI reflection), personalization, full server+client deletion.
- [ ] **Phase 7:** Safety evaluation across EN/TE/Roman TE, spelling variations, indirect distress & mixed-language cases, documentation, final regression sweep.

## Known Limitations (Phase 4)
- Music, mini-games, and journal activities intentionally render honest `Coming in Phase 5` / `Coming in Phase 6` preview states rather than fake interactive players.
- Activity accept/decline and optional feedback live ephemerally in memory for the current session only.
- `MELLOW_DEMO_MODE=true` remains the default in `backend/.env`; users can switch explicitly to `Live AI` inside Companion.
