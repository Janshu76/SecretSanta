import enum
import uuid
from datetime import UTC, date, datetime

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    String,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class GiftStatus(str, enum.Enum):
    pending = "pending"
    browsing = "browsing"
    ordered = "ordered"
    wrapped = "wrapped"


def _utcnow() -> datetime:
    return datetime.now(UTC)


class Room(Base):
    __tablename__ = "rooms"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    room_code: Mapped[str] = mapped_column(String(12), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    budget_cap: Mapped[float] = mapped_column(Float, nullable=False)
    currency: Mapped[str] = mapped_column(String(10), nullable=False, default="INR")
    exchange_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    # Stored as SHA-256 hex digest of the high-entropy CSPRNG admin token
    admin_token: Mapped[str] = mapped_column(String(128), nullable=False)
    is_drawn: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow
    )

    participants: Mapped[list["Participant"]] = relationship(
        back_populates="room",
        cascade="all, delete-orphan",
        order_by="Participant.name",
    )
    exclusions: Mapped[list["Exclusion"]] = relationship(
        back_populates="room",
        cascade="all, delete-orphan",
    )


class Participant(Base):
    __tablename__ = "participants"
    __table_args__ = (
        UniqueConstraint("room_id", "name", name="uq_participant_room_name"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    room_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    is_claimed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    pin_hash: Mapped[str | None] = mapped_column(String(128), nullable=True)
    vibe_tags: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    hard_nos: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    one_liner: Mapped[str | None] = mapped_column(String(100), nullable=True)
    assigned_to_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("participants.id", ondelete="SET NULL"), nullable=True
    )
    gift_status: Mapped[GiftStatus] = mapped_column(
        Enum(GiftStatus, name="gift_status_enum", native_enum=False),
        nullable=False,
        default=GiftStatus.pending,
    )

    room: Mapped["Room"] = relationship(back_populates="participants")
    assigned_to: Mapped["Participant | None"] = relationship(
        remote_side=[id],
        foreign_keys=[assigned_to_id],
        post_update=True,
    )

    @property
    def has_profile(self) -> bool:
        return bool(self.vibe_tags or self.hard_nos or (self.one_liner and self.one_liner.strip()))


class Exclusion(Base):
    __tablename__ = "exclusions"
    __table_args__ = (
        UniqueConstraint("room_id", "giver_id", "receiver_id", name="uq_exclusion_pair"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    room_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False, index=True
    )
    giver_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("participants.id", ondelete="CASCADE"), nullable=False
    )
    receiver_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("participants.id", ondelete="CASCADE"), nullable=False
    )

    room: Mapped["Room"] = relationship(back_populates="exclusions")
    giver: Mapped["Participant"] = relationship(foreign_keys=[giver_id])
    receiver: Mapped["Participant"] = relationship(foreign_keys=[receiver_id])
