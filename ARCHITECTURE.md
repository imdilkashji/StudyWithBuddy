# StudyWithBuddy — System Architecture

## Product Layers

```
┌─────────────────────────────────────────────────────────┐
│  Expo App (React Native + TypeScript)                   │
│  • Expo Router navigation                               │
│  • Zustand (client state) + React Query (server cache)  │
│  • NativeWind-ready theme via design tokens             │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│  Service Layer (frontend/src/services)                 │
│  auth • schedule • ai • gamification • notifications    │
│  ocr • analytics • discipline                           │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│  Domain Engines                                         │
│  scheduling/engine — rule-based + spaced repetition     │
│  ai/geminiClient — modular prompts, RAG-ready           │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│  Firebase                                             │
│  Auth • Firestore • Storage • Cloud Functions           │
└─────────────────────────────────────────────────────────┘
```

## AI Module (RAG-Ready)

- `ai/prompts.ts` — personality-aware system prompts
- `ai/geminiClient.ts` — transport layer; swap for Cloud Function proxy in prod
- Future: `ai/embeddings.ts`, `ai/rag.ts` for syllabus/note semantic search

## Scheduling Engine

Inputs: syllabus topics, weak subjects, time windows, exam dates, energy preferences.

Outputs: `StudyBlock[]` with modes (`focus`, `pomodoro`, `revision`).

Algorithm:
1. Distribute weak subjects across prime slots
2. Insert spaced repetition every 4 days
3. Cap daily load via `dailyDurationMinutes`
4. Missed session → `rescheduleMissedBlock` + discipline nudges

## Auto-Discipline Loop

1. User generates schedule → `scheduleBlockReminders`
2. 10 min before → push notification
3. Start time → focus nudge
4. Missed (Cloud Function `disciplineCheck`) → Firestore notification + client reschedule
5. `disciplineService.handleMissedSession` — follow-up + XP/streak warnings

## Scalability Path

| Concern | Current | Scale |
|---------|---------|-------|
| AI keys | Client `.env` | Cloud Functions proxy only |
| Rate limit | In-memory CF | Redis / Firestore counters |
| OCR | Vision API CF | Queue + batch processing |
| Search | — | Pinecone / Vertex embeddings |
| Community | Placeholder | Realtime DB / separate service |
