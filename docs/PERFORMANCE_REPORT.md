# Mellow — Performance Report

> Measurements recorded on the local development environment (`http://127.0.0.1:8000` / Vite production build). Metrics not directly instrumented (such as hardware CPU % wattage or long-run RSS profiling) are explicitly marked **Unverified**.

## 1. Production Bundle & Lazy Chunks (`vite build` — 6.00s)
| Asset | Raw Size | Gzip Size |
| --- | --- | --- |
| `index.html` | 0.94 kB | 0.50 kB |
| `index.css` | 40.06 kB | 7.88 kB |
| `index.js` (initial shell + Home + Companion) | 354.38 kB | 109.78 kB |
| `PlaySpaceView` (lazy) | 24.86 kB | 6.55 kB |
| `JournalView` (lazy) | 23.33 kB | 6.64 kB |
| `CalmSpaceView` (lazy) | 14.21 kB | 3.99 kB |
| `MusicSanctuaryView` (lazy) | 13.07 kB | 3.97 kB |
| `PrivacyAndPrefsView` (lazy) | 11.03 kB | 3.14 kB |
| `ambientEngine` (lazy) | 5.71 kB | 2.00 kB |
| `journalDb` (lazy) | 2.08 kB | 0.84 kB |

## 2. Measured Backend & Live Gemini Latency
| Endpoint | Measured Latency |
| --- | --- |
| `GET /api/v1/health` (cold first request) | **122.6 ms** |
| `POST /api/v1/sessions` | **9.8 ms** |
| `GET /api/v1/activities` | **13.8 ms** |
| `POST /api/v1/chat` (Demo Mode + LangGraph + Tool execution) | **48.7 ms** |
| `POST /api/v1/chat` (Live Gemini `gemini-3.5-flash-lite` + structured output) | **1,463.5 ms** |

## 3. Optimizations Verified
- GPU-composited `transform`/`opacity` CSS keyframes on `AmbientOrb` (replaced per-frame `borderRadius` animations).
- `React.lazy` + `Suspense` route code-splitting for Music, Calm, Play, Journal, and Privacy Centre.
- Procedural Web Audio API soundscapes (zero multi-megabyte MP3 downloads; full `AudioContext.close()` on unmount).
- Reduced-motion support (`prefers-reduced-motion` + manual `Full` / `Gentle` / `Reduced` toggle).

## 4. Unverified Metrics
- Continuous CPU % / RAM RSS profiling on Intel Core i3-7020U across extended 60-minute sessions is **unverified** (requires dedicated OS/DevTools profiler capture).
