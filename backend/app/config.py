import os


MAX_MESSAGE_LENGTH = 5000


def get_allowed_origins() -> list[str]:
    """Return allowed CORS origins from FRONTEND_URL."""
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173").strip()
    if not frontend_url:
        return ["http://localhost:5173"]
    return [origin.strip().rstrip("/") for origin in frontend_url.split(",") if origin.strip()]
