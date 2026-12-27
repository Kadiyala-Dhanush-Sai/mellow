# Mellow — System Architecture

## Overview
Mellow uses a strictly decoupled architecture:
- **Frontend (`frontend/`):** React 18, TypeScript, Tailwind CSS v4, Framer Motion, Lucide icons, Vite 6 with lazy-loaded views (`MusicSanctuaryView`, `CalmSpaceView`, `PlaySpaceView`, `JournalView`, `PrivacyAndPrefsView`).
- **Backend (`backend/`):** FastAPI, Pydantic v2 (`extra="forbid"`), LangGraph `StateGraph` (12 explicit nodes), `langchain-google-genai` (`gemini-3.5-flash-lite`), and thread-safe ephemeral in-memory session & rate-limit stores.

## Directory Structure
```text
Mellow/
├── backend/
│   ├── app/
│   │   ├── agent/         # graph.py, prompts.py, tools.py, tool_selector.py
│   │   ├── data/          # activity_registry.py, support_resources.py
│   │   ├── models/        # schemas.py
│   │   ├── routers/       # health.py, sessions.py, chat.py, activities.py, journal.py
│   │   ├── safety/        # deterministic.py, contextual.py, fallbacks.py, output_validator.py
│   │   ├── services/      # sessions.py, rate_limiter.py, gemini.py, demo.py, errors.py
│   │   ├── config.py
│   │   └── main.py
│   └── tests/             # 55 pytest tests (incl. safety eval, adversarial, deletion)
├── frontend/
│   └── src/
│       ├── api/           # Typed fetch client (mellowApi.ts)
│       ├── audio/         # Procedural Web Audio API engine (ambientEngine.ts)
│       ├── components/    # home/, layout/, companion/, music/, calm/, play/, journal/, settings/
│       ├── data/          # activityRegistry.ts, musicCatalogue.ts, journalPrompts.ts, phaseFeatures.ts
│       ├── storage/       # journalDb.ts (IndexedDB), preferences.ts
│       ├── store/         # useMellowStore.tsx
│       └── tests/         # 14 Vitest + RTL tests
└── docs/                  # API, Architecture, Safety, Security, Privacy, Performance, Audio, Deployment
```

## Key Architectural Decisions
1. **Separate Tool & Structured-Output Nodes:** Live verification showed `gemini-3.5-flash-lite` returns `tool_calls` with empty text content on `bind_tools` turns. Keeping tool execution and structured response generation as separate bounded nodes preserves schema integrity.
2. **No Silent Fallback:** Live Gemini errors (`502` / `503`) surface explicitly so the user chooses whether to retry or switch to Demo Mode.
3. **Fail-Closed Safety:** Safety screening runs before tool selection and generation; contextual assessment cannot downgrade deterministic `high`/`critical` findings; unexpected assessment errors return `503 safety_assessment_unavailable`.
4. **Fixed Dual Activity Registry:** Both backend and frontend maintain matching trusted activity registries; unknown IDs and arbitrary URLs are rejected on both sides.
5. **Conversation Preservation:** `CompanionView` stays mounted via CSS `hidden` when navigating to Music, Calm, Play, or Journal so in-memory conversations survive activity switches.
