from app.models import (
    BriefSection,
    DeliverableItem,
    ProjectBrief,
    SCOPING_CATEGORIES,
    ScopingCategory,
    ScopingItem,
)


TO_BE_CONFIRMED = "To be confirmed"

CATEGORY_LABELS: dict[ScopingCategory, str] = {
    "project type": "Project type",
    "business/audience": "Business / audience",
    "pages": "Pages",
    "features": "Features",
    "design style": "Design style",
    "content and images": "Content and images",
    "deadline": "Deadline",
    "budget": "Budget",
    "online payment": "Online payment",
    "responsibilities": "Responsibilities",
    "acceptance criteria": "Acceptance criteria",
}

DELIVERABLE_CATEGORIES: tuple[ScopingCategory, ...] = (
    "project type",
    "pages",
    "features",
    "design style",
    "content and images",
    "online payment",
    "responsibilities",
    "acceptance criteria",
)


def _confirmed_value(item: ScopingItem | None) -> tuple[str, bool]:
    if (
        item is not None
        and item.status == "confirmed"
        and not item.needs_review
        and item.requirement
        and item.requirement.strip()
    ):
        return item.requirement.strip(), True
    return TO_BE_CONFIRMED, False


def build_brief(verified_items: list[ScopingItem]) -> ProjectBrief:
    """Build the project brief and deliverables checklist strictly from verified confirmed items."""
    by_category: dict[ScopingCategory, ScopingItem] = {
        item.category: item for item in verified_items
    }

    sections = []
    for category in SCOPING_CATEGORIES:
        value, confirmed = _confirmed_value(by_category.get(category))
        sections.append(
            BriefSection(
                category=category,
                label=CATEGORY_LABELS[category],
                value=value,
                confirmed=confirmed,
            )
        )

    deliverables = []
    for category in DELIVERABLE_CATEGORIES:
        text, confirmed = _confirmed_value(by_category.get(category))
        deliverables.append(
            DeliverableItem(
                category=category,
                label=CATEGORY_LABELS[category],
                text=text,
                confirmed=confirmed,
            )
        )

    return ProjectBrief(sections=sections, deliverables=deliverables)
