# Mellow — Project Status

> *"A little space for everything you feel."*

## Current Phase
- **Phase 8: Controlled-Access Deployment Preparation** — **Local preparation complete** (no external push, paid service, public deploy, or Live AI activation). Awaiting user action to create private GitHub repo and connect Render/Vercel.

## Completed Checkpoints
| Phase | Commit | Summary |
| --- | --- | --- |
| Phase 1 | `a04219e` | Project foundation, design system, Sanctuary Home, GPU-composited `AmbientOrb`, `MoodSelector` |
| Phase 2 | `475fc68` | Modular FastAPI backend, ephemeral sessions, rate limiter, LangGraph workflow, layered safety, Demo Mode |
| Phase 3 | `6f79406` | Live Gemini (`gemini-3.5-flash-lite`), structured emotional understanding, Companion UI, safety-support UI |
| Phase 4 | `389881c` | Live Gemini tool calling check, fixed activity registry, 11 allowlisted tools, 12-node LangGraph, consent UI |
| Phase 5 | `0fab827` | KIRAN helpline removed (PIB PRID=2006265), Music Sanctuary + Web Audio ambient mixer, Calm Space, 7 mini-games |
| Phase 6 | `68d2949` | Private Journal (IndexedDB), EN/TE/Roman TE prompts, consent-gated AI reflection, Personalization, Privacy Centre |
| Phase 7 | `08f26ae` | Security headers, Privacy Centre server-session deletion, Telugu indirect-distress fix, 30-case safety eval, full docs |
| Phase 8 | *(pending commit)* | Fail-closed `MELLOW_ACCESS_CODE` gate, brute-force limiter, `MELLOW_ALLOW_LIVE_AI=false` kill switch, `render.yaml`, `frontend/vercel.json` (CSP + SPA rewrites), cold-start notice, `docs/DEPLOYMENT.md` |

## Final Verification Results
- **Backend tests (`pytest -v`):** **55/55 passed** (6.17s) — including 30/30 multilingual safety eval (`FP=0`, `FN=0`, `recall=1.0`, `entertainment_leaks=0`).
- **Backend lint (`ruff check .`):** All checks passed.
- **Frontend tests (`vitest run`):** **14/14 passed** across 5 files (13.44s).
- **TypeScript (`tsc --noEmit`):** 0 errors.
- **Production build (`npm run build`):** Passed in 6.00s with lazy-loaded views.
- **Frontend dependency audit (`npm audit --omit=dev`):** 0 vulnerabilities.
- **Live Gemini latency:** **1,463.5 ms** (`gemini-3.5-flash-lite`, `is_demo=False`); Demo Mode + tool execution **48.7 ms**.

## Documentation Suite
- `README.md`, `PROJECT_STATUS.md`
- `docs/API.md`, `docs/ARCHITECTURE.md`, `docs/SAFETY_EVALUATION.md`, `docs/SECURITY_REVIEW.md`
- `docs/PRIVACY_AND_DATA.md`, `docs/PERFORMANCE_REPORT.md`, `docs/AUDIO_AND_LICENSES.md`, `docs/DEPLOYMENT_READINESS.md`
