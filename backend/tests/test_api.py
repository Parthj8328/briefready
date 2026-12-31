import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.config import MAX_MESSAGE_LENGTH
from app.main import app, rate_limiter
from app.models import AnalyzeResponse, SCOPING_CATEGORIES, ScopingItem


client = TestClient(app)


@pytest.fixture(autouse=True)
def reset_rate_limiter() -> None:
    rate_limiter.reset()


def _sample_items() -> list[ScopingItem]:
    return [
        ScopingItem(
            category=category,
            requirement="e-commerce website" if category == "project type" else None,
            status="confirmed" if category == "project type" else "missing",
            quote="e-commerce website" if category == "project type" else None,
            question=None if category == "project type" else f"Can you clarify {category}?",
            priority="high",
        )
        for category in SCOPING_CATEGORIES
    ]


def test_health_returns_ok() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_rejects_empty_message() -> None:
    response = client.post("/api/analyze", json={"message": ""})
    assert response.status_code == 422
    assert "empty" in response.json()["detail"].lower()


@pytest.mark.parametrize("bad_message", ["   ", "\n\t  \r\n"])
def test_rejects_whitespace_only_message(bad_message: str) -> None:
    response = client.post("/api/analyze", json={"message": bad_message})
    assert response.status_code == 422
    assert "whitespace" in response.json()["detail"].lower()


def test_rejects_message_over_max_length() -> None:
    long_message = "a" * (MAX_MESSAGE_LENGTH + 1)
    response = client.post("/api/analyze", json={"message": long_message})
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert str(MAX_MESSAGE_LENGTH) in detail
    assert str(MAX_MESSAGE_LENGTH + 1) in detail


def test_rejects_message_over_max_length_with_padding_spaces() -> None:
    padded_message = (" " * 10) + ("a" * (MAX_MESSAGE_LENGTH - 5))
    response = client.post("/api/analyze", json={"message": padded_message})
    assert response.status_code == 422
    assert str(MAX_MESSAGE_LENGTH) in response.json()["detail"]


def test_accepts_message_at_exact_max_length(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("app.main.analyze_with_gemini", lambda _msg: _sample_items())
    boundary_message = "a" * MAX_MESSAGE_LENGTH
    response = client.post("/api/analyze", json={"message": boundary_message})
    assert response.status_code == 200
    assert len(response.json()["items"]) == 11


def test_rejects_missing_message_field() -> None:
    response = client.post("/api/analyze", json={})
    assert response.status_code == 422
    assert "message" in response.json()["detail"].lower()


@pytest.mark.parametrize("bad_value", [None, 123, True, ["hello"], {"text": "hello"}])
def test_rejects_non_string_message(bad_value: object) -> None:
    response = client.post("/api/analyze", json={"message": bad_value})
    assert response.status_code == 422
    assert "text" in response.json()["detail"].lower()


def test_rejects_invalid_json_body() -> None:
    response = client.post(
        "/api/analyze",
        content="{not valid json",
        headers={"Content-Type": "application/json"},
    )
    assert response.status_code == 422
    assert "json" in response.json()["detail"].lower()


def test_valid_sample_message_returns_all_categories(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("app.main.analyze_with_gemini", lambda _msg: _sample_items())
    sample = (
        "Hi, I need a modern e-commerce website for my clothing store. "
        "I need it ASAP, keep it simple."
    )
    response = client.post("/api/analyze", json={"message": sample})
    assert response.status_code == 200
    items = response.json()["items"]
    assert [item["category"] for item in items] == list(SCOPING_CATEGORIES)


def test_cors_allows_configured_frontend_origin() -> None:
    response = client.options(
        "/api/analyze",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_blocks_unknown_origin() -> None:
    response = client.options(
        "/api/analyze",
        headers={
            "Origin": "https://evil.example",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )
    assert response.headers.get("access-control-allow-origin") is None


def test_scoping_categories_match_spec() -> None:
    assert len(SCOPING_CATEGORIES) == 11
    assert SCOPING_CATEGORIES == (
        "project type",
        "business/audience",
        "pages",
        "features",
        "design style",
        "content and images",
        "deadline",
        "budget",
        "online payment",
        "responsibilities",
        "acceptance criteria",
    )


def test_scoping_item_and_response_models() -> None:
    item = ScopingItem(
        category="project type",
        requirement="e-commerce website",
        status="confirmed",
        quote="e-commerce website",
        question=None,
        priority="high",
    )
    from app.brief import build_brief

    payload = AnalyzeResponse(items=[item], brief=build_brief([item]), vague_terms_found=[])
    assert payload.items[0].needs_review is False

    with pytest.raises(ValidationError):
        ScopingItem(
            category="unknown category",  # type: ignore[arg-type]
            requirement="something",
            status="confirmed",
            quote="something",
            question=None,
            priority="high",
        )
