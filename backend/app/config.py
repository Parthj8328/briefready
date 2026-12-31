import os
from pathlib import Path

from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BASE_DIR.parent

# Load backend/.env and root .env if present (existing shell env vars take priority).
load_dotenv(BASE_DIR / ".env")
load_dotenv(REPO_ROOT / ".env")

MAX_MESSAGE_LENGTH = 5000
DEFAULT_GEMINI_MODEL = "gemini-3.8-flash"
GEMINI_TIMEOUT_MS = 30_000
RATE_LIMIT_MAX_REQUESTS = 10
RATE_LIMIT_WINDOW_SECONDS = 60


def get_allowed_origins() -> list[str]:
    """Return allowed CORS origins from FRONTEND_URL."""
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173").strip()
    if not frontend_url:
        return ["http://localhost:5173"]
    return [origin.strip().rstrip("/") for origin in frontend_url.split(",") if origin.strip()]


def get_gemini_api_key() -> str | None:
    """Return GEMINI_API_KEY from environment, or None if missing."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    return api_key or None


def get_gemini_model() -> str:
    """Return configured Gemini model, defaulting to gemini-3.8-flash."""
    model = os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip()
    return model or DEFAULT_GEMINI_MODEL
