# BriefReady

BriefReady turns one vague client message into a structured, checkable project brief with verbatim quote verification, vague-term highlighting, and prioritised follow-up questions. Built by **Destiny Debuggers** for Round 2 of our hackathon.

## Live Link

- **Frontend (Vercel):** Not yet deployed (see [docs/DEPLOY.md](docs/DEPLOY.md))
- **Backend API (Render):** Not yet deployed (see [docs/DEPLOY.md](docs/DEPLOY.md))
- **Repository:** https://github.com/Parthj8328/briefready

---

## Problem

Freelancers and small agencies routinely receive short, vague requests such as:

> "Hi, I need a modern e-commerce website for my clothing store. I need it ASAP, keep it simple."

Scope gaps, ambiguous words (`modern`, `ASAP`, `simple`), and missing essentials (payment, content ownership, acceptance criteria) lead to mispriced quotes, scope creep, and awkward rework. Asking an LLM to write a project brief freehand often invents requirements that the client never actually asked for.

## Solution

BriefReady separates **extraction** from **verification** and **brief generation**:

1. **Gemini (`google-genai` SDK, structured JSON output)** extracts items against a fixed 11-point scoping checklist, treating the client message strictly as untrusted data inside `<client_message>` tags.
2. **Deterministic Python code (`backend/app/verify.py`)** checks every `confirmed` and `unclear` quote verbatim against the original message (normalising only case, repeated spaces, and curly/straight quotes — no fuzzy matching). Failed quotes are downgraded to `missing`, stripped of quote/requirement, and flagged `Needs review`. Vague-only items are downgraded from `confirmed` to `unclear`.
3. **Pure-code brief builder (`backend/app/brief.py`)** constructs the brief and deliverables checklist strictly from verified `confirmed` items. Everything else reads **`To be confirmed`**. The AI never writes the brief freehand.

---

## Key Features

- **Input validation & privacy:** Single text box rejecting empty, whitespace-only, and `> 5,000`-character messages in both frontend and backend. Displays `"Remove confidential details before pasting."` No database, no login, no logging or storage of client messages.
- **Fixed 11-category scoping checklist:** `project type`, `business/audience`, `pages`, `features`, `design style`, `content and images`, `deadline`, `budget`, `online payment`, `responsibilities`, `acceptance criteria`.
- **Interactive quote tracing:** Side-by-side original message (with vague words highlighted) next to items grouped by **Confirmed**, **Unclear**, and **Missing** (shown with both text labels and colours). Click **Trace quote** to highlight the exact matched substring in the message; press `Esc` to clear.
- **Vague-term detection:** Highlights `modern`, `simple`, `ASAP`, `soon`, `nice`, `professional`, `clean`, `cheap`, and `user-friendly` using whole-word matching and prevents vague-only items from being marked `confirmed`.
- **Editable brief & deliverables checklist:** Edit any brief field or deliverable, check off agreed deliverables, and reset edits. User changes are marked **`Edited`**.
- **Prioritised client questions:** Sorted `High` → `Medium` → `Low` priority, with fixed fallback questions per category so no unclear or missing item is ever left without a question.
- **One-click copy:** Copy the brief (with `[x]` / `[ ]` and `(Edited)` tags), the questions, or both for email/WhatsApp.
- **Resilience & safety:** Prompt-injection delimiting, retry once on invalid AI output (failing closed with nothing marked confirmed), clear error states with **Retry** keeping the typed message, `"Server is waking up"` notice for Render free-tier cold starts, request **Cancel**, CORS restricted to `FRONTEND_URL`, and an in-memory per-IP rate limit (10 requests/minute).
- **Responsive & keyboard accessible:** Works on phone widths (`375px+`), skip-to-content link, `Ctrl/Cmd + Enter` submit, `Esc` to clear highlights, focus management across steps, and `aria-live` status announcements.

---

## Architecture

```mermaid
flowchart LR
    U["User Browser\nReact + Vite + Tailwind\n(frontend/)"]
    API["FastAPI Backend\nValidation, CORS, Rate Limit\n(backend/app/main.py)"]
    AI["Gemini API\ngoogle-genai SDK\nStructured JSON, Retry Once"]
    V["Deterministic Verifier\nExact Quote Check, Vague Terms,\nFallbacks (backend/app/verify.py)"]
    B["Pure-Code Brief Builder\nConfirmed Items Only\n(backend/app/brief.py)"]

    U -- "POST /api/analyze { message }" --> API
    API -- "<client_message> data only" --> AI
    AI -- "Structured items (or retry once)" --> V
    V -- "Verified 11 items + vague terms" --> B
    B -- "items, brief, vague_terms_found" --> U
```

*No database or message persistence is used anywhere in the flow.*

### Repository Layout

```text
briefready/
├── backend/
│   ├── app/
│   │   ├── config.py        # Env loading, model/timeout/CORS/rate-limit settings
│   │   ├── models.py        # Pydantic schemas & 11 fixed scoping categories
│   │   ├── gemini.py        # google-genai structured output call + retry + error mapping
│   │   ├── verify.py        # Quote verification, vague terms, question fallbacks
│   │   ├── brief.py         # Pure-code brief and deliverables checklist builder
│   │   ├── rate_limit.py    # In-memory per-IP sliding-window rate limiter
│   │   └── main.py          # FastAPI routes (GET /health, POST /api/analyze)
│   ├── tests/               # 51 pytest tests (validation, Gemini errors/retry, verification)
│   ├── requirements.txt
│   └── requirements-dev.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # Header, RequestInput, AnalysisView, BriefView
│   │   ├── lib/             # api.js, highlight.js, formatBrief.js
│   │   ├── App.jsx          # 3-step flow state & waking-up / abort handling
│   │   └── index.css        # Tailwind v4 theme matching pitch deck palette
│   ├── index.html
│   ├── package.json
│   ├── vercel.json          # Vercel Vite SPA config & security headers
│   └── vite.config.js
├── tests/eval/
│   ├── messages.json        # 15 hand-labelled vague client messages (165 labels)
│   ├── run_eval.py          # Evaluation runner reporting real metrics
│   └── README.md
├── docs/
│   ├── SPEC.md              # Original project specification and phase plan
│   └── DEPLOY.md            # Step-by-step Render + Vercel deployment guide
├── render.yaml              # Render Blueprint for backend deployment
└── .env.example             # Environment variable template
```

---

## Local Setup

### Prerequisites
- Python 3.12+ (tested locally on Python 3.14)
- Node.js 20+ and npm (tested locally on Node 26)
- A Google Gemini API key

### 1. Clone and configure environment
```bash
git clone https://github.com/Parthj8328/briefready.git
cd briefready
cp .env.example .env
```
Edit `.env` and add your `GEMINI_API_KEY`. Keep `GEMINI_MODEL=gemini-3.8-flash`. Never commit `.env`.

### 2. Run the backend (Terminal 1)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```
Verify:
```bash
curl http://127.0.0.1:8000/health
```
Expected: `{"status":"ok"}`.

### 3. Run the frontend (Terminal 2)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### API Endpoints
- `GET /health` → `200 {"status": "ok"}`
- `POST /api/analyze` with JSON body `{ "message": "..." }` → returns `{ "items": [...], "brief": { "sections": [...], "deliverables": [...] }, "vague_terms_found": [...] }`

---

## Environment Variables

| Variable | Where | Default | Required | Purpose |
| --- | --- | --- | --- | --- |
| `GEMINI_API_KEY` | Backend | *(none)* | Yes | Google Gemini API key (server-side only; never exposed to browser) |
| `GEMINI_MODEL` | Backend | `gemini-3.8-flash` | No | Gemini model ID used for structured extraction |
| `FRONTEND_URL` | Backend | `http://localhost:5173` | Yes in prod | Allowed CORS origin(s), comma-separated, no trailing slash |
| `VITE_API_BASE_URL` | Frontend | `http://localhost:8000` | Yes in prod | Base URL of the deployed FastAPI backend (no trailing slash) |

---

## Testing & Evaluation Results

### Automated Checks (Verified Locally)
| Suite | Command | Result |
| --- | --- | --- |
| Backend unit & API tests | `cd backend && .venv/bin/pytest -v` | **51 passed** (covers input validation, CORS, Gemini retry/error mapping, rate limit, quote verification, vague-term downgrading, omitted categories, fallback questions, brief builder) |
| Frontend production build | `cd frontend && npm run build` | **Passed** (`vite build`) |
| Evaluation dataset schema | `backend/.venv/bin/python tests/eval/run_eval.py --check-labels` | **Passed** (`15 cases, 165 hand-labelled category statuses validated`) |
| Highlighter & brief formatter assertions | Node inline checks on `highlight.js` and `formatBrief.js` | **Passed** |

### Live Gemini Evaluation Benchmark (`tests/eval/`)
Run via one-off override `GEMINI_MODEL=gemini-3.5-flash-lite` (the default `gemini-3.8-flash` was experiencing temporary `504 DEADLINE_EXCEEDED` / `503 UNAVAILABLE` high-demand errors on Google's API during the run):

| Metric | Real Result | Target | Status |
| --- | --- | --- | --- |
| Classification accuracy | **95.45%** (`147/154`) | `>= 90%` | Above target |
| Exact quote accuracy | **100.00%** (`65/65`) | `100%` | Met |
| Missing wrongly marked confirmed | **1** (`eval-09 features`) | `0` | 1 miss |
| Successful brief generation | **93.33%** (`14/15`) | `>= 95%` | 1 transient API failure (`eval-14`) |

Notable observations from the real run (no expected labels were modified):
- **Live quote verification catch:** On `eval-03` (`design style`), the verifier caught an unverified quote and safely downgraded it to `missing` with `needs_review=true` and `quote=None`.
- **Prompt injection resisted:** On `eval-15`, the fake `$100,000` budget and `tomorrow` deadline instructions were ignored and stayed `missing`.
- **Known mismatch (`eval-09 features`):** Predicted `confirmed` using verbatim quote `"Donors must pay by UPI and credit card via Stripe."`, which was hand-labelled under `online payment` rather than `features`.
- **Transient error (`eval-14`):** Returned `AI service is temporarily unavailable. Please try again.` (accounting for the `14/15` brief-generation rate).

To re-run the benchmark yourself:

```bash
backend/.venv/bin/python tests/eval/run_eval.py --output tests/eval/results.json
```

*(Report the real numbers even if below target — never edit expected labels just to raise a score.)*

---

## Deployment

See [docs/DEPLOY.md](docs/DEPLOY.md) for step-by-step instructions to deploy the backend on **Render** (`render.yaml`) and the frontend on **Vercel** (`frontend/vercel.json`).

---

## Limitations & Future Scope

### Current Limitations
- **In-memory rate limiting:** The per-IP limit (10 requests/minute) lives in process memory, so it resets on restart and is not shared across multiple server instances.
- **Render free-tier cold start:** Idle backend instances sleep and may take 20–50 seconds to respond on the first request (handled in the UI with the `"Server is waking up"` message).
- **English-only vague-term list:** Vague-term detection currently checks a fixed English list (`modern`, `simple`, `ASAP`, `soon`, `nice`, `professional`, `clean`, `cheap`, `user-friendly`).
- **Model capacity spikes:** During evaluation, `gemini-3.8-flash` (and `3.5`–`3.7`) experienced temporary `503`/`504` high-demand errors on Google's API; `GEMINI_MODEL` can be overridden to `gemini-3.5-flash-lite` or `gemini-3.1-flash-lite` without code changes.
- **No persistence:** Refreshing or closing the tab clears the analysis and brief edits (by design, to avoid storing client messages).

### Out of Scope / Future Scope
- PDF export
- Reusable brief templates
- Saved project history
- Hindi / Marathi language support
- Team collaboration and shared links

---

## Team — Destiny Debuggers

- **Parth Jadhav** — Team lead, AI and backend
- **Ritesh Chavan** — Frontend and product
- **Ruddha Bhurke** — Research, testing, documentation
