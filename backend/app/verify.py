import re

from app.models import ItemPriority, SCOPING_CATEGORIES, ScopingCategory, ScopingItem


VAGUE_TERMS: tuple[str, ...] = (
    "modern",
    "simple",
    "ASAP",
    "soon",
    "nice",
    "professional",
    "clean",
    "cheap",
    "user-friendly",
)

FALLBACK_QUESTIONS: dict[ScopingCategory, str] = {
    "project type": "What kind of website, app, or digital product do you need built?",
    "business/audience": "Who is your business and target audience?",
    "pages": "Which specific pages or screens should be included?",
    "features": "Which key features or user actions do you need in the first version?",
    "design style": "What visual style do you want, and can you share 2 or 3 reference sites you like?",
    "content and images": "Will you provide the text, logo, and photos/product images, or should we plan to create them?",
    "deadline": "What exact launch date or target timeline are you aiming for?",
    "budget": "What budget range do you have in mind for this project?",
    "online payment": "Do you need online payments, and if so which payment provider or methods?",
    "responsibilities": "Which tasks will you handle (such as hosting, domain, or approvals) and which should we handle?",
    "acceptance criteria": "How will you decide the project is complete and ready to sign off?",
}

DEFAULT_PRIORITIES: dict[ScopingCategory, ItemPriority] = {
    "project type": "high",
    "business/audience": "high",
    "pages": "high",
    "features": "high",
    "design style": "medium",
    "content and images": "medium",
    "deadline": "high",
    "budget": "high",
    "online payment": "high",
    "responsibilities": "medium",
    "acceptance criteria": "medium",
}

_CURLY_QUOTE_MAP = str.maketrans(
    {
        "\u2018": "'",
        "\u2019": "'",
        "\u201a": "'",
        "\u201b": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u201e": '"',
        "\u201f": '"',
    }
)

# Non-substantive filler words ignored only when testing whether a phrase
# containing a vague term carries any concrete requirement beyond that term.
_FILLER_WORDS: frozenset[str] = frozenset(
    {
        "a",
        "an",
        "the",
        "i",
        "we",
        "my",
        "our",
        "it",
        "its",
        "me",
        "us",
        "you",
        "this",
        "that",
        "need",
        "needs",
        "want",
        "wants",
        "would",
        "like",
        "prefer",
        "should",
        "must",
        "can",
        "to",
        "be",
        "is",
        "are",
        "was",
        "keep",
        "make",
        "get",
        "do",
        "have",
        "has",
        "very",
        "really",
        "super",
        "just",
        "quite",
        "pretty",
        "also",
        "and",
        "or",
        "but",
        "as",
        "by",
        "for",
        "with",
        "in",
        "on",
        "at",
        "of",
        "please",
        "something",
        "look",
        "looks",
        "looking",
        "feel",
        "feeling",
        "style",
        "design",
        "aesthetic",
        "deadline",
        "timeline",
        "delivery",
        "delivered",
        "done",
        "ready",
        "finish",
        "finished",
        "launch",
        "launched",
        "possible",
        "budget",
        "cost",
        "price",
        "priced",
        "pricing",
        "way",
    }
)

_VAGUE_TERM_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    (term, re.compile(rf"(?<!\w){re.escape(term)}(?!\w)", re.IGNORECASE))
    for term in VAGUE_TERMS
]


def normalise_text(text: str) -> str:
    """Normalise only case, repeated whitespace, and curly/straight quotes."""
    normalised = text.translate(_CURLY_QUOTE_MAP).lower()
    return re.sub(r"\s+", " ", normalised).strip()


def quote_exists_in_message(quote: str | None, message: str) -> bool:
    """Check whether quote appears verbatim in message after minimal normalisation."""
    if not quote:
        return False
    normalised_quote = normalise_text(quote)
    if not normalised_quote:
        return False
    return normalised_quote in normalise_text(message)


def find_vague_terms(text: str) -> list[str]:
    """Return canonical vague terms that appear in text, preserving spec order."""
    return [term for term, pattern in _VAGUE_TERM_PATTERNS if pattern.search(text)]


def _rests_only_on_vague_terms(text: str) -> bool:
    if not find_vague_terms(text):
        return False

    without_vague = normalise_text(text)
    for _term, pattern in _VAGUE_TERM_PATTERNS:
        without_vague = pattern.sub(" ", without_vague)

    tokens = re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", without_vague)
    concrete_tokens = [token for token in tokens if token not in _FILLER_WORDS]
    return len(concrete_tokens) == 0


def _ensure_question(question: str | None, category: ScopingCategory) -> str:
    if question and question.strip():
        return question.strip()
    return FALLBACK_QUESTIONS[category]


def _make_missing_item(
    category: ScopingCategory,
    priority: ItemPriority | None = None,
    question: str | None = None,
    needs_review: bool = False,
) -> ScopingItem:
    return ScopingItem(
        category=category,
        requirement=None,
        status="missing",
        quote=None,
        question=_ensure_question(question, category),
        priority=priority or DEFAULT_PRIORITIES[category],
        needs_review=needs_review,
    )


def verify_items(items: list[ScopingItem], original_message: str) -> list[ScopingItem]:
    """Verify AI-extracted items deterministically against the original client message.

    Rules enforced:
    1. Every confirmed or unclear item must carry a quote found in the original message
       after normalising only case, repeated spaces, and curly/straight quotes.
       Failed quotes are downgraded to missing, stripped of quote/requirement, and flagged needs_review.
    2. Confirmed items whose quote or requirement rests only on vague terms become unclear.
    3. Missing items never carry a quote or requirement.
    4. Unclear and missing items always have a follow-up question (fixed fallback per category).
    5. Any omitted category is added as missing; duplicate categories keep the first entry.
    """
    verified_by_category: dict[ScopingCategory, ScopingItem] = {}

    for item in items:
        category = item.category
        if category in verified_by_category:
            continue

        if item.status == "missing":
            verified_by_category[category] = _make_missing_item(
                category=category,
                priority=item.priority,
                question=item.question,
                needs_review=False,
            )
            continue

        if not quote_exists_in_message(item.quote, original_message):
            verified_by_category[category] = _make_missing_item(
                category=category,
                priority=item.priority,
                question=item.question,
                needs_review=True,
            )
            continue

        status = item.status
        requirement = item.requirement.strip() if item.requirement and item.requirement.strip() else None
        quote = item.quote.strip() if item.quote else None

        if status == "confirmed":
            if (quote and _rests_only_on_vague_terms(quote)) or (
                requirement and _rests_only_on_vague_terms(requirement)
            ):
                status = "unclear"

        if status == "unclear":
            verified_by_category[category] = ScopingItem(
                category=category,
                requirement=requirement,
                status="unclear",
                quote=quote,
                question=_ensure_question(item.question, category),
                priority=item.priority,
                needs_review=False,
            )
        else:
            verified_by_category[category] = ScopingItem(
                category=category,
                requirement=requirement or quote,
                status="confirmed",
                quote=quote,
                question=None,
                priority=item.priority,
                needs_review=False,
            )

    return [
        verified_by_category.get(category, _make_missing_item(category))
        for category in SCOPING_CATEGORIES
    ]
