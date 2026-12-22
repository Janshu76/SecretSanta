import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models import GiftStatus

_PIN_PATTERN = r"^\d{4}$"


def _clean_string_list(values: list[str], *, max_items: int | None = None, max_len: int = 50) -> list[str]:
    cleaned: list[str] = []
    seen: set[str] = set()
    for item in values:
        text = item.strip()
        if not text:
            continue
        if len(text) > max_len:
            raise ValueError(f"Each item must be at most {max_len} characters.")
        key = text.lower()
        if key not in seen:
            seen.add(key)
            cleaned.append(text)
    if max_items is not None and len(cleaned) > max_items:
        raise ValueError(f"You can select at most {max_items} items.")
    return cleaned


# --- Health ---

class HealthResponse(BaseModel):
    status: str = "ok"


# --- Room creation ---

class RoomCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    budget_cap: float = Field(..., gt=0)
    currency: str = Field(default="INR", min_length=1, max_length=10)
    exchange_date: date | None = None
    participant_names: list[str] = Field(..., min_length=2)

    @field_validator("name", "currency")
    @classmethod
    def strip_text(cls, v: str) -> str:
        text = v.strip()
        if not text:
            raise ValueError("Field cannot be blank.")
        return text

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, v: str) -> str:
        return v.upper()

    @field_validator("participant_names")
    @classmethod
    def validate_participants(cls, names: list[str]) -> list[str]:
        cleaned: list[str] = []
        seen: set[str] = set()
        for raw in names:
            name = raw.strip()
            if not name:
                continue
            if len(name) > 80:
                raise ValueError(f"Participant name '{name[:20]}...' exceeds 80 characters.")
            key = name.lower()
            if key in seen:
                raise ValueError(f"Duplicate participant name: '{name}'.")
            seen.add(key)
            cleaned.append(name)
        if len(cleaned) < 2:
            raise ValueError("At least 2 unique participants are required.")
        return cleaned


class RoomCreateResponse(BaseModel):
    id: uuid.UUID
    room_code: str
    name: str
    budget_cap: float
    currency: str
    exchange_date: date | None
    is_drawn: bool
    admin_token: str
    participant_count: int
    created_at: datetime


# --- Public Room View ---

class ParticipantPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    is_claimed: bool


class RoomPublicResponse(BaseModel):
    room_code: str
    name: str
    budget_cap: float
    currency: str
    exchange_date: date | None
    is_drawn: bool
    participants: list[ParticipantPublic]


# --- Auth (Claim / Login) ---

class ClaimRequest(BaseModel):
    participant_id: uuid.UUID
    pin: str = Field(..., pattern=_PIN_PATTERN)


class LoginRequest(BaseModel):
    participant_id: uuid.UUID
    pin: str = Field(..., pattern=_PIN_PATTERN)


class ParticipantSelfSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    is_claimed: bool
    vibe_tags: list[str]
    hard_nos: list[str]
    one_liner: str | None
    gift_status: GiftStatus


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    participant: ParticipantSelfSummary


# --- Participant Profile & Match ---

class ProfileUpdateRequest(BaseModel):
    vibe_tags: list[str] = Field(default_factory=list, max_length=3)
    hard_nos: list[str] = Field(default_factory=list, max_length=20)
    one_liner: str | None = Field(default=None, max_length=100)
    gift_status: GiftStatus | None = None

    @field_validator("vibe_tags")
    @classmethod
    def validate_vibe_tags(cls, v: list[str]) -> list[str]:
        return _clean_string_list(v, max_items=3, max_len=40)

    @field_validator("hard_nos")
    @classmethod
    def validate_hard_nos(cls, v: list[str]) -> list[str]:
        return _clean_string_list(v, max_items=20, max_len=80)

    @field_validator("one_liner")
    @classmethod
    def strip_one_liner(cls, v: str | None) -> str | None:
        if v is None:
            return None
        text = v.strip()
        return text or None


class MatchResponse(BaseModel):
    name: str
    vibe_tags: list[str]
    hard_nos: list[str]
    one_liner: str | None
    budget_cap: float
    currency: str


# --- Admin ---

class ParticipantAdminView(BaseModel):
    id: uuid.UUID
    name: str
    is_claimed: bool
    has_profile: bool
    gift_status: GiftStatus


class ExclusionRequest(BaseModel):
    giver_id: uuid.UUID
    receiver_id: uuid.UUID
    action: Literal["add", "remove"] = "add"


class ExclusionView(BaseModel):
    id: uuid.UUID
    giver_id: uuid.UUID
    giver_name: str
    receiver_id: uuid.UUID
    receiver_name: str


class ExclusionActionResponse(BaseModel):
    status: Literal["added", "removed"]
    exclusion: ExclusionView | None = None


class PairingView(BaseModel):
    giver_id: uuid.UUID
    giver_name: str
    receiver_id: uuid.UUID
    receiver_name: str
    gift_status: GiftStatus


class RoomAdminResponse(BaseModel):
    id: uuid.UUID
    room_code: str
    name: str
    budget_cap: float
    currency: str
    exchange_date: date | None
    is_drawn: bool
    created_at: datetime
    participants: list[ParticipantAdminView]
    exclusions: list[ExclusionView]
    pairings: list[PairingView] | None = None


class DrawResponse(BaseModel):
    is_drawn: bool
    pairings: list[PairingView]


class ResetPinResponse(BaseModel):
    participant_id: uuid.UUID
    name: str
    is_claimed: bool
