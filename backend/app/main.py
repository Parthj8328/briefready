from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.brief import build_brief
from app.config import (
    RATE_LIMIT_MAX_REQUESTS,
    RATE_LIMIT_WINDOW_SECONDS,
    get_allowed_origins,
)
from app.gemini import AnalysisError, analyze_with_gemini
from app.models import AnalyzeRequest, AnalyzeResponse, HealthResponse
from app.rate_limit import InMemoryRateLimiter
from app.verify import find_vague_terms, verify_items


app = FastAPI(
    title="BriefReady API",
    description="Turns a vague client message into a structured, checkable project brief.",
    version="0.3.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)

rate_limiter = InMemoryRateLimiter(
    max_requests=RATE_LIMIT_MAX_REQUESTS,
    window_seconds=RATE_LIMIT_WINDOW_SECONDS,
)


def _format_validation_error(exc: RequestValidationError) -> str:
    errors = exc.errors()
    if not errors:
        return "Invalid request body."

    first = errors[0]
    err_type = first.get("type", "")
    loc = first.get("loc", ())
    raw_message = first.get("msg", "Invalid request body.")

    if err_type == "json_invalid":
        return "Request body must be valid JSON."

    if err_type == "missing" and "message" in loc:
        return "Missing required field 'message'."

    if raw_message.startswith("Value error, "):
        return raw_message.removeprefix("Value error, ")

    return raw_message


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    # Do not log request bodies so client messages are never stored or logged.
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content={"detail": _format_validation_error(exc)},
    )


@app.exception_handler(AnalysisError)
async def analysis_exception_handler(_request: Request, exc: AnalysisError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
    )


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    return HealthResponse(status="ok")


@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze_message(payload: AnalyzeRequest, request: Request) -> AnalyzeResponse:
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check(client_ip)

    raw_items = analyze_with_gemini(payload.message)
    verified_items = verify_items(raw_items, payload.message)
    vague_terms_found = find_vague_terms(payload.message)
    brief = build_brief(verified_items)

    return AnalyzeResponse(
        items=verified_items,
        brief=brief,
        vague_terms_found=vague_terms_found,
    )
