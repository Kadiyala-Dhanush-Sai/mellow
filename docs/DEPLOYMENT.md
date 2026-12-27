# Mellow — Controlled-Access Deployment Guide (Phase 8)

> **Important:** This guide deploys Mellow as a **controlled-access, Demo-Mode-only prototype** for authorized adult testers using fictional scenarios. It is **not** approved for public production use, minors, or real sensitive mental-health data.

## 1. Hosting Architecture & Costs (\$0/month Free Tier)
| Component | Platform | Plan | Key Limits |
| --- | --- | --- | --- |
| Source control | **GitHub** (private repo `mellow`) | Free | Unlimited private repos |
| Frontend | **Vercel** | Hobby (Free) | 100 deploys/day; Password Protection is Pro-only (\$20/mo), so use **Vercel Authentication** (*All Deployments*) + **1 free Shareable Link** |
| Backend | **Render** | Free Web Service | 0.1 CPU, **512 MB RAM**, 750 hrs/mo, spins down after **15 min idle** (12–60s cold start), ephemeral in-memory state resets on sleep/redeploy |

Measured local backend footprint: **131.5 MB RSS** (~25.7% of Render's 512 MB free-tier limit), **3.65s** cold import startup.

## 2. Hosted Safety & Access Restrictions
- **`MELLOW_ENV=production`**: Disables `/docs`, `/redoc`, and `/openapi.json`; enforces **fail-closed** (`503`) if `MELLOW_ACCESS_CODE` is missing.
- **`MELLOW_ACCESS_CODE`**: Required via `X-Access-Code` header on **every** content-processing endpoint (`POST /api/v1/sessions`, `POST /api/v1/chat`, `POST /api/v1/journal/reflect`, emotion confirmation, activity decision/feedback). Constant-time comparison (`hmac.compare_digest`), brute-force rate limited (`ACCESS_CODE_MAX_ATTEMPTS_PER_MINUTE=10`).
- **`MELLOW_DEMO_MODE=true`** and **`MELLOW_ALLOW_LIVE_AI=false`**: Direct API attempts to request `mode: "live"` return **`403 live_ai_disabled`**. Zero user content is sent to Gemini during hosted Demo testing.

## 3. Step 1 — Create Private GitHub Repository (No Public Push)
1. Create a **Private** repository named `mellow` on GitHub (empty — do not initialize README or `.gitignore`).
2. From `/home/harry/Documents/AI &ML/Mellow`:
   ```bash
   git remote add origin https://github.com/<your-username>/mellow.git
   git push -u origin main
   ```
   *(Do not commit `backend/.env` — verified ignored by `.gitignore`.)*

## 4. Step 2 — Deploy Backend to Render
1. In Render Dashboard → **New** → **Web Service** (or **Blueprint** using `render.yaml`).
2. Connect the private `mellow` repo, branch **`main`**, **Root Directory:** `backend`.
3. **Runtime:** Python `3.12.16`
4. **Build Command:** `uv sync --frozen --no-dev`
5. **Start Command:** `.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1 --proxy-headers --forwarded-allow-ips='*'`
6. **Health Check Path:** `/api/v1/health`
7. **Instance count:** **1** (`--workers 1`) — required while sessions and rate limits live in process memory.
8. **Environment Variables** (set directly in Render Dashboard — never commit secrets):
   - `MELLOW_ENV=production`
   - `MELLOW_DEMO_MODE=true`
   - `MELLOW_ALLOW_LIVE_AI=false`
   - `MELLOW_ACCESS_CODE=<generate strong random secret>`
   - `CORS_ORIGINS=https://<your-vercel-domain>.vercel.app` *(exact origin, NO wildcards)*
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - `SESSION_TTL_SECONDS=3600`
   - `RATE_LIMIT_PER_MINUTE=30`
   - `ACCESS_CODE_MAX_ATTEMPTS_PER_MINUTE=10`
   - Leave `GEMINI_API_KEY` empty while `MELLOW_ALLOW_LIVE_AI=false`.

## 5. Step 3 — Deploy Frontend to Vercel
1. In Vercel Dashboard → **Add New Project** → import private `mellow` repo.
2. **Root Directory:** `frontend` (uses `frontend/vercel.json` automatically).
3. **Framework Preset:** Vite · **Install:** `npm ci` · **Build:** `npm run build` · **Output:** `dist`.
4. **Environment Variable:** `VITE_API_BASE_URL=https://<your-render-service>.onrender.com` *(never add `GEMINI_API_KEY` or `MELLOW_ACCESS_CODE` to `VITE_*`!)*.
5. **Deployment Protection:** Enable **Vercel Authentication** on *All Deployments* (free on Hobby) and generate the **1 Shareable Link** for authorized adult testers.
6. After Vercel assigns the exact `https://...vercel.app` URL, update `CORS_ORIGINS` in Render to match it exactly and trigger a Render redeploy.

## 6. Cold-Start, Redeploy & Rollback
- **Cold starts:** Free Render services sleep after 15 minutes of inactivity; the first request takes ~15–60s and invalidates in-memory sessions. The frontend displays a friendly wake-up retry notice.
- **Redeploy:** Push approved changes to `main` (auto-deploys on both platforms).
- **Rollback:** Revert to any prior checkpoint (`08f26ae`, `68d2949`, `0fab827`, `389881c`, `6f79406`, `475fc68`, `a04219e`) in Render/Vercel deployment history or via `git revert`.

## 7. Remaining Public-Production Blockers
- Multi-worker Redis/shared session & rate-limit stores required before scaling beyond 1 worker.
- Paid Gemini billing tier / Vertex AI ZDR verification required before enabling `MELLOW_ALLOW_LIVE_AI=true`.
- Independent mental-health, child-safety, and assistive-technology audits required before any public or minor access.
