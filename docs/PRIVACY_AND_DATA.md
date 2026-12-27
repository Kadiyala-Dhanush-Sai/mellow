# Mellow — Privacy & Data Lifecycle

> Development prototype for fictional scenarios and consenting adult testers — not a clinical, medical, or HIPAA/GDPR-certified service. Do not deploy publicly or make available to minors.

## 1. Ephemeral Session Memory (Backend, In-Memory)
- **Stored while active:** Session ID, SHA-256 hash of session token, mode (`demo` / `live`), bounded conversation history, user-confirmed moods, dismissed/asked emotion labels, declined/accepted activity IDs, and optional activity feedback.
- **Cleared when:** User clicks **End & delete**, session TTL expires, or backend server restarts.
- **Zero logging:** Conversation text, journal excerpts, tokens, and API keys are never written to application logs.

## 2. Browser-Local Storage (Client Only)
- **IndexedDB (`mellow_private_journal`):** Optional journal entries saved **only after** the user acknowledges the shared-device privacy warning. Users can also write temporarily in memory without saving.
- **`localStorage` (`mellow.*` keys):** Non-sensitive explicit preferences (`mellow.theme.v1`, `mellow.motion.v1`, `mellow.preferences.v1`, `mellow.journal.local_storage_ack.v1`).
- **Important limitation:** Browser-local storage is **not encrypted**. Anyone with access to the same unlocked device or browser profile may be able to read saved entries.

## 3. External AI Provider (`Google Gemini`, Live AI Mode Only)
- Only messages you explicitly send in **Live AI** mode, or journal excerpts you **explicitly edit and consent to** inside **Reflect with AI**, are transmitted to Gemini (`gemini-3.5-flash-lite`).
- **Demo Mode** sends **nothing** to external AI providers.
- **Journal reflection** sends **only the selected excerpt** — never other journal entries or conversation history — and is **never persisted on Mellow's server**.
- **Limitation:** Mellow cannot delete data already transmitted to an external AI provider; external provider retention policies apply.

## 4. Never Collected
- No camera, microphone, or biometric data.
- No ads, analytics, third-party trackers, or hidden emotional profiles.
- No server-side journal database or automatic cloud sync.

## 5. Deletion Controls
Users can independently export or delete journal data, reset personalization preferences, end/delete the current conversation, or run **Delete all Mellow data** in the Privacy Centre (removes Mellow's IndexedDB database and `mellow.*` `localStorage` keys without touching unrelated browser data).

---

## 6. Google Gemini API Data-Handling Summary (Verified 2026-12-27)
Per Google's official Gemini API Additional Terms of Service:
- **Free Tier (Unpaid):** Prompts and responses **may** be used to improve Google products/models and read by human reviewers (with identifiers stripped). Google explicitly advises: **do not submit sensitive, confidential, or personal information to Unpaid Services.** (EEA, Switzerland, and UK receive paid-tier protections by default.)
- **Paid Tier (Billing Linked):** Prompts and responses are **not** used to train or improve Google models. Short-term safety/abuse logging still occurs for policy enforcement. For strict Zero Data Retention (ZDR), Google directs enterprises to Vertex AI.

Because Mellow is a development prototype, test with **fictional scenarios only** unless operating on an appropriately contracted tier with proper user disclosures.
