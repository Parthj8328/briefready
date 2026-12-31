# BriefReady

BriefReady turns a single vague client message into a structured, checkable project brief with exact quote verification and prioritised follow-up questions.

## Stack

- **Frontend:** React (Vite, JavaScript) + Tailwind CSS (`frontend/`)
- **Backend:** Python + FastAPI + Pydantic (`backend/`)
- **AI:** Google Gemini API via `google-genai` SDK (structured JSON output)
- **Hosting:** Vercel (frontend), Render (backend)

## Repository Layout

- `backend/` — FastAPI API, Gemini integration, verification, and brief builder (starting Phase 1)
- `frontend/` — React + Vite + Tailwind CSS UI (starting Phase 4)
- `tests/eval/` — Evaluation dataset and scoring script (starting Phase 8)
- `docs/SPEC.md` — Full project specification and phase plan
- `.env.example` — Template for required environment variables

## Status

Phase 0 complete (project scaffolding and specification). Setup instructions and test results will be completed in later phases.

## Team — Destiny Debuggers

- Parth Jadhav — Team lead, AI and backend
- Ritesh Chavan — Frontend and product
- Ruddha Bhurke — Research, testing, documentation
