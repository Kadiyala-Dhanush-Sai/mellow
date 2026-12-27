# Mellow — Security Review

## 1. Implemented Security Controls
| Area | Control | Status |
| --- | --- | --- |
| Session credentials | `secrets.token_urlsafe(32)`, SHA-256 hash in memory, `hmac.compare_digest` verification | Verified |
| Session ownership & expiry | Rejects missing/wrong tokens (`401`), expired sessions (`401`), deleted sessions (`404`); in-flight writes cannot recreate deleted sessions | Verified |
| Mode isolation | `demo` vs `live` session mismatch returns `409` | Verified |
| Rate limiting | Thread-safe sliding window per client (`429` + `Retry-After`) | Verified |
| Input validation | Strict Pydantic v2 (`extra="forbid"`), max message length, blank rejection | Verified |
| Tool allowlist | Explicit allowlist; blocks unknown tools, URL/path/shell patterns, autonomous feedback submission; 3-tool/turn limit, 3s timeout | Verified |
| XSS prevention | React text rendering throughout; zero `dangerouslySetInnerHTML` | Verified |
| HTTP security headers | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` | Verified |
| Credential hygiene | `backend/.env` ignored by Git; secret scan clean across all tracked files | Verified |
| Sensitive logging | Zero conversation/journal/token logging; error handlers return safe generic codes | Verified |

## 2. Dependency Audit
- **Frontend (`npm audit --omit=dev`):** **0 vulnerabilities** (`info: 0, low: 0, moderate: 0, high: 0, critical: 0`).
- **Backend key packages:** `fastapi 0.168.5`, `pydantic 2.14.4`, `langgraph 1.3.6`, `langchain-google-genai 4.6.1`.

## 3. Unresolved Items (Prototype Scope)
- **Single-process in-memory stores:** Sessions and rate limits are not shared across multiple workers (blocker for public multi-worker hosting).
- **No Content-Security-Policy (CSP) header on frontend server:** Should be configured at the reverse proxy / CDN before any public hosting.
- **Unencrypted IndexedDB storage:** Browser-local journal entries rely on OS/device security.
