# Mellow — Deployment Readiness Assessment

## Classification
| Context | Status | Rationale |
| --- | --- | --- |
| **Local development prototype** | **Ready** | Verified end-to-end across 55 backend tests, 14 frontend tests, Ruff, `tsc`, build, and 4-viewport browser checks. |
| **Controlled adult-testing prototype (fictional scenarios)** | **Ready (with disclosures)** | Explicit AI disclosures, Demo Mode default, verified Tele-MANAS/ERSS/WHL contacts, consent-gated reflection, and Privacy Centre in place. |
| **Public deployment candidate** | **NOT Ready** | Blocked by requirements listed below. |
| **Suitable for minors** | **NOT Approved** | Requires qualified child-safety, legal/age-consent, and mental-health review. |

## Blockers for Public Deployment
1. **Multi-worker Session & Rate-Limit Stores:** Replace single-process in-memory stores with Redis or managed distributed storage.
2. **HTTPS, Reverse-Proxy CSP & Production CORS:** Configure TLS, strict `Content-Security-Policy`, and explicit production origin allowlist.
3. **Gemini Billing Tier Verification:** Confirm paid Cloud Billing tier (no model training / human review) or Vertex AI ZDR before handling any real user text.
4. **Provider Quota & Incident Response:** Configure billing alerts, quota limits, and non-sensitive operational monitoring.
5. **Independent Mental-Health & Child-Safety Review:** Required before any real-world public or minor access.
6. **External Accessibility Audit:** Perform formal assistive-technology audit (NVDA/VoiceOver/JAWS) beyond automated checks.
