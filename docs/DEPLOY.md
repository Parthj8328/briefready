# BriefReady Deployment Guide (Render + Vercel)

This guide deploys:
- **Backend (FastAPI + Gemini)** on **Render** using [render.yaml](../render.yaml)
- **Frontend (React + Vite + Tailwind CSS)** on **Vercel** using [frontend/vercel.json](../frontend/vercel.json)

## 1. Before you deploy

1. Merge all phase branches into `main` on GitHub (`https://github.com/Parthj8328/briefready`).
2. Confirm no secrets (`.env`, API keys) are committed to GitHub.
3. Have your **Gemini API key** ready from Google AI Studio.

---

## 2. Deploy the backend on Render

### Option A — Blueprint (recommended)
1. Log in to [Render](https://render.com) → **New** → **Blueprint**.
2. Connect your GitHub repository `Parthj8328/briefready` (branch: `main`).
3. Render automatically reads [render.yaml](../render.yaml) and creates the `briefready-api` web service with:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/health`
4. When prompted for secrets, fill in:
   - `GEMINI_API_KEY`: your Google Gemini API key
   - `FRONTEND_URL`: temporarily set `http://localhost:5173` (you will update this to your real Vercel URL in Step 4)
5. Keep `GEMINI_MODEL` set to `gemini-3.8-flash` and click **Apply**.
6. Wait until the deploy finishes and copy your live backend URL (for example `https://briefready-api.onrender.com`).

### Option B — Manual Web Service
If you prefer creating it manually:
1. **New** → **Web Service** → select `Parthj8328/briefready`.
2. **Runtime:** Python 3
3. **Root Directory:** `backend`
4. **Build Command:** `pip install -r requirements.txt`
5. **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
6. **Health Check Path:** `/health`
7. **Environment Variables:**
   - `PYTHON_VERSION` = `3.12.8`
   - `GEMINI_API_KEY` = `<your key>`
   - `GEMINI_MODEL` = `gemini-3.8-flash`
   - `FRONTEND_URL` = `http://localhost:5173` (update in Step 4)

### Check backend health
Open `<your-render-url>/health` in your browser or run:
```bash
curl https://<your-render-url>/health
```
Expected: `{"status":"ok"}`.

---

## 3. Deploy the frontend on Vercel

1. Log in to [Vercel](https://vercel.com) → **Add New…** → **Project**.
2. Import `Parthj8328/briefready` (branch: `main`).
3. Configure project settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build` (read from `vercel.json`)
   - **Output Directory:** `dist` (read from `vercel.json`)
4. Under **Environment Variables**, add:
   - `VITE_API_BASE_URL` = `https://<your-render-url>` *(no trailing slash)*
5. Click **Deploy**.
6. Once live, copy your production frontend URL (for example `https://briefready.vercel.app`).

---

## 4. Connect CORS on Render

1. Return to Render → `briefready-api` → **Environment**.
2. Set `FRONTEND_URL` to your exact Vercel production URL (no trailing slash), e.g.:
   ```
   https://briefready.vercel.app
   ```
   *(Multiple origins can be comma-separated if needed, e.g. `https://briefready.vercel.app,http://localhost:5173`.)*
3. Click **Save Changes** — Render restarts the service automatically.

---

## 5. Verify the live end-to-end flow

1. Open your Vercel URL (on desktop and on a phone width).
2. Click **Try sample message** → **Analyze message**.
   - If the Render free-tier service was asleep, confirm the **"Server is waking up"** notice appears after ~6 seconds and finishes cleanly once awake.
3. On the Analysis page, click **Trace quote** on a `Confirmed` or `Unclear` item and confirm the exact words highlight inside the original message.
4. Click **View brief & questions**, edit one brief field (verify the **`Edited`** badge appears), click **Copy brief** and **Copy questions**, and click **Start over**.
5. Test bad input: submit empty text and confirm it is rejected inline.

---

## 6. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Browser shows "Could not reach the BriefReady server" / CORS error | `FRONTEND_URL` on Render does not match Vercel URL exactly (or has a trailing slash) | Set `FRONTEND_URL` to the exact `https://...vercel.app` origin and redeploy Render |
| Frontend calls `localhost:8000` in production | `VITE_API_BASE_URL` was missing when Vercel built the app | Set `VITE_API_BASE_URL` in Vercel env vars and trigger a **Redeploy** |
| API returns `503 AI service is not configured on the server.` | `GEMINI_API_KEY` missing on Render | Add `GEMINI_API_KEY` under Render → Environment |
| API returns `503 Configured AI model was not found.` | Invalid `GEMINI_MODEL` value | Confirm `GEMINI_MODEL=gemini-3.8-flash` |
| API returns `429` | In-memory per-IP limit (10/min) or Gemini quota exceeded | Wait 60 seconds and retry |
| First request takes 20–50 seconds | Render free tier cold start | Expected on free tier; warm the service by opening `/health` before a live judge demo |
