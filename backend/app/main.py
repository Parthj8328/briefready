from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_allowed_origins
from app.models import AnalyzeRequest, AnalyzeResponse, HealthResponse


app = FastAPI(
    title="BriefReady API",
    description="Turns a vague client message into a structured, checkable project brief.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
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


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    return HealthResponse(status="ok")


@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze_message(payload: AnalyzeRequest) -> AnalyzeResponse:
    # Input is validated by AnalyzeRequest. AI analysis is added in Phase 2.
    _ = payload
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Analysis engine is not yet enabled.",
    )
