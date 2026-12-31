from typing import Literal

from pydantic import BaseModel, ConfigDict, field_validator

from app.config import MAX_MESSAGE_LENGTH


SCOPING_CATEGORIES: tuple[str, ...] = (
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

ScopingCategory = Literal[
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
]

ItemStatus = Literal["confirmed", "unclear", "missing"]
ItemPriority = Literal["high", "medium", "low"]


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"


class AnalyzeRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=False)

    message: str

    @field_validator("message", mode="before")
    @classmethod
    def check_is_string(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("Message must be text.")
        return value

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("Please enter a client message. Empty or whitespace-only text is not allowed.")
        if len(value) > MAX_MESSAGE_LENGTH:
            raise ValueError(
                f"Message is too long ({len(value)} characters). Please keep it to {MAX_MESSAGE_LENGTH} characters or fewer."
            )
        return value


class GeminiScopingItem(BaseModel):
    """Schema requested directly from Gemini structured output."""

    category: ScopingCategory
    requirement: str | None
    status: ItemStatus
    quote: str | None
    question: str | None
    priority: ItemPriority


class GeminiAnalysisOutput(BaseModel):
    items: list[GeminiScopingItem]


class ScopingItem(BaseModel):
    category: ScopingCategory
    requirement: str | None = None
    status: ItemStatus
    quote: str | None = None
    question: str | None = None
    priority: ItemPriority
    needs_review: bool = False


class BriefSection(BaseModel):
    category: ScopingCategory
    label: str
    value: str
    confirmed: bool


class DeliverableItem(BaseModel):
    category: ScopingCategory
    label: str
    text: str
    confirmed: bool


class ProjectBrief(BaseModel):
    sections: list[BriefSection]
    deliverables: list[DeliverableItem]


class AnalyzeResponse(BaseModel):
    items: list[ScopingItem]
    brief: ProjectBrief
    vague_terms_found: list[str] = []
