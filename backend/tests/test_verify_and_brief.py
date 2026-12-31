import pytest
from fastapi.testclient import TestClient

from app.brief import DELIVERABLE_CATEGORIES, TO_BE_CONFIRMED, build_brief
from app.main import app, rate_limiter
from app.models import SCOPING_CATEGORIES, ScopingItem
from app.verify import (
    FALLBACK_QUESTIONS,
    VAGUE_TERMS,
    find_vague_terms,
    normalise_text,
    quote_exists_in_message,
    verify_items,
)


client = TestClient(app)

SAMPLE_MESSAGE = (
    "Hi, I need a modern e-commerce website for my clothing store. "
    "I need it ASAP, keep it simple."
)


@pytest.fixture(autouse=True)
def reset_rate_limiter() -> None:
    rate_limiter.reset()


def test_normalise_text_only_handles_case_spaces_and_curly_quotes() -> None:
    raw = "  \u201cHello\u201d   It\u2019s   a  TEST!  "
    assert normalise_text(raw) == '"hello" it\'s a test!'
    # Punctuation other than curly quotes is preserved (no fuzzy stripping).
    assert normalise_text("hello, world!") == "hello, world!"


def test_quote_verification_rejects_fake_and_fuzzy_quotes() -> None:
    assert quote_exists_in_message("clothing store", SAMPLE_MESSAGE) is True
    # Case, repeated spaces, and curly quotes should match.
    message_with_curly = "We\u2019d like a  \u201cclothing   store\u201d site."
    assert quote_exists_in_message('we\'d like a "clothing store"', message_with_curly) is True
    # Fake / hallucinated / paraphrased quotes must fail (no fuzzy matching).
    assert quote_exists_in_message("online payment with Stripe", SAMPLE_MESSAGE) is False
    assert quote_exists_in_message("e commerce website", SAMPLE_MESSAGE) is False
    assert quote_exists_in_message("clothing shop", SAMPLE_MESSAGE) is False
    assert quote_exists_in_message("modern clothing store", SAMPLE_MESSAGE) is False
    assert quote_exists_in_message("", SAMPLE_MESSAGE) is False
    assert quote_exists_in_message("   ", SAMPLE_MESSAGE) is False
    assert quote_exists_in_message(None, SAMPLE_MESSAGE) is False


def test_fake_quote_never_stays_confirmed_or_unclear() -> None:
    raw = [
        ScopingItem(
            category="budget",
            requirement="$5,000 budget",
            status="confirmed",
            quote="my budget is $5,000",
            question=None,
            priority="high",
        ),
        ScopingItem(
            category="online payment",
            requirement="Stripe checkout",
            status="unclear",
            quote="accept cards online",
            question="Which Stripe account?",
            priority="high",
        ),
    ]
    verified = {item.category: item for item in verify_items(raw, SAMPLE_MESSAGE)}

    budget = verified["budget"]
    assert budget.status == "missing"
    assert budget.quote is None
    assert budget.requirement is None
    assert budget.needs_review is True
    assert budget.question == FALLBACK_QUESTIONS["budget"]

    payment = verified["online payment"]
    assert payment.status == "missing"
    assert payment.quote is None
    assert payment.requirement is None
    assert payment.needs_review is True
    assert payment.question == "Which Stripe account?"


@pytest.mark.parametrize("term", VAGUE_TERMS)
def test_single_vague_term_cannot_stay_confirmed(term: str) -> None:
    message = f"I want it {term}."
    raw = [
        ScopingItem(
            category="design style",
            requirement=term,
            status="confirmed",
            quote=term,
            question=None,
            priority="medium",
        )
    ]
    verified = {item.category: item for item in verify_items(raw, message)}
    item = verified["design style"]
    assert item.status == "unclear"
    assert item.quote == term
    assert item.question == FALLBACK_QUESTIONS["design style"]


def test_vague_phrases_downgrade_but_concrete_items_stay_confirmed() -> None:
    raw = [
        ScopingItem(
            category="project type",
            requirement="e-commerce website",
            status="confirmed",
            quote="modern e-commerce website",
            question=None,
            priority="high",
        ),
        ScopingItem(
            category="business/audience",
            requirement="clothing store",
            status="confirmed",
            quote="clothing store",
            question=None,
            priority="high",
        ),
        ScopingItem(
            category="design style",
            requirement="modern",
            status="confirmed",
            quote="modern e-commerce website",
            question=None,
            priority="medium",
        ),
        ScopingItem(
            category="deadline",
            requirement="ASAP delivery",
            status="confirmed",
            quote="I need it ASAP",
            question=None,
            priority="high",
        ),
        ScopingItem(
            category="features",
            requirement="keep it simple",
            status="confirmed",
            quote="keep it simple",
            question=None,
            priority="high",
        ),
    ]
    verified = {item.category: item for item in verify_items(raw, SAMPLE_MESSAGE)}

    assert verified["project type"].status == "confirmed"
    assert verified["business/audience"].status == "confirmed"
    assert verified["design style"].status == "unclear"
    assert verified["deadline"].status == "unclear"
    assert verified["features"].status == "unclear"


def test_find_vague_terms_detects_terms_accurately() -> None:
    found = find_vague_terms(SAMPLE_MESSAGE)
    assert found == ["modern", "simple", "ASAP"]

    assert find_vague_terms("Must be user-friendly and asap, very clean!") == [
        "ASAP",
        "clean",
        "user-friendly",
    ]
    # Should not match inside unrelated words like "modernise" or "cleaner" or "nicely".
    assert find_vague_terms("We will modernise the cleaner catalog nicely.") == []


def test_missing_items_never_keep_quote_or_requirement() -> None:
    raw = [
        ScopingItem(
            category="budget",
            requirement="Maybe $1000",
            status="missing",
            quote="clothing store",
            question=None,
            priority="high",
        )
    ]
    verified = {item.category: item for item in verify_items(raw, SAMPLE_MESSAGE)}
    budget = verified["budget"]
    assert budget.status == "missing"
    assert budget.quote is None
    assert budget.requirement is None
    assert budget.question == FALLBACK_QUESTIONS["budget"]


def test_omitted_categories_added_and_duplicates_ignored() -> None:
    raw = [
        ScopingItem(
            category="project type",
            requirement="e-commerce website",
            status="confirmed",
            quote="e-commerce website",
            question=None,
            priority="high",
        ),
        ScopingItem(
            category="project type",
            requirement="duplicate should be ignored",
            status="confirmed",
            quote="clothing store",
            question=None,
            priority="low",
        ),
    ]
    verified = verify_items(raw, SAMPLE_MESSAGE)
    assert [item.category for item in verified] == list(SCOPING_CATEGORIES)
    assert verified[0].requirement == "e-commerce website"
    for item in verified[1:]:
        assert item.status == "missing"
        assert item.quote is None
        assert item.question == FALLBACK_QUESTIONS[item.category]


def test_brief_builder_uses_only_verified_confirmed_items() -> None:
    raw = [
        ScopingItem(
            category="project type",
            requirement="e-commerce website",
            status="confirmed",
            quote="e-commerce website",
            question=None,
            priority="high",
        ),
        ScopingItem(
            category="business/audience",
            requirement="clothing store",
            status="confirmed",
            quote="clothing store",
            question=None,
            priority="high",
        ),
        ScopingItem(
            category="design style",
            requirement="modern",
            status="confirmed",
            quote="modern",
            question=None,
            priority="medium",
        ),
        ScopingItem(
            category="budget",
            requirement="$10,000",
            status="confirmed",
            quote="totally hallucinated quote",
            question=None,
            priority="high",
        ),
    ]
    verified = verify_items(raw, SAMPLE_MESSAGE)
    brief = build_brief(verified)

    sections = {s.category: s for s in brief.sections}
    assert sections["project type"].value == "e-commerce website"
    assert sections["project type"].confirmed is True
    assert sections["business/audience"].value == "clothing store"
    assert sections["business/audience"].confirmed is True

    # Unclear, fake-quote (needs_review), and omitted items must all read "To be confirmed".
    for category in SCOPING_CATEGORIES:
        if category not in ("project type", "business/audience"):
            assert sections[category].value == TO_BE_CONFIRMED
            assert sections[category].confirmed is False

    deliverables = {d.category: d for d in brief.deliverables}
    assert list(deliverables.keys()) == list(DELIVERABLE_CATEGORIES)
    assert deliverables["project type"].text == "e-commerce website"
    assert deliverables["project type"].confirmed is True
    assert deliverables["design style"].text == TO_BE_CONFIRMED
    assert deliverables["online payment"].text == TO_BE_CONFIRMED


def test_api_analyze_verifies_quotes_and_returns_brief(monkeypatch: pytest.MonkeyPatch) -> None:
    def fake_gemini(_msg: str) -> list[ScopingItem]:
        return [
            ScopingItem(
                category="project type",
                requirement="e-commerce website",
                status="confirmed",
                quote="e-commerce website",
                question=None,
                priority="high",
            ),
            ScopingItem(
                category="budget",
                requirement="$9,999",
                status="confirmed",
                quote="budget is $9,999",
                question=None,
                priority="high",
            ),
            ScopingItem(
                category="deadline",
                requirement="ASAP",
                status="confirmed",
                quote="ASAP",
                question=None,
                priority="high",
            ),
        ]

    monkeypatch.setattr("app.main.analyze_with_gemini", fake_gemini)
    response = client.post("/api/analyze", json={"message": SAMPLE_MESSAGE})
    assert response.status_code == 200
    data = response.json()

    items_by_cat = {item["category"]: item for item in data["items"]}
    assert len(items_by_cat) == 11
    assert items_by_cat["project type"]["status"] == "confirmed"
    assert items_by_cat["budget"]["status"] == "missing"
    assert items_by_cat["budget"]["needs_review"] is True
    assert items_by_cat["budget"]["quote"] is None
    assert items_by_cat["deadline"]["status"] == "unclear"
    assert items_by_cat["online payment"]["status"] == "missing"
    assert items_by_cat["online payment"]["question"] == FALLBACK_QUESTIONS["online payment"]

    assert data["vague_terms_found"] == ["modern", "simple", "ASAP"]

    brief_sections = {s["category"]: s for s in data["brief"]["sections"]}
    assert brief_sections["project type"]["value"] == "e-commerce website"
    assert brief_sections["budget"]["value"] == TO_BE_CONFIRMED
    assert brief_sections["deadline"]["value"] == TO_BE_CONFIRMED
