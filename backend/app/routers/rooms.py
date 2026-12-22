import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.deps import get_current_participant, get_room_or_404, require_admin
from app.models import Exclusion, Participant, Room
from app.schemas import (
    AuthTokenResponse,
    ClaimRequest,
    DrawResponse,
    ExclusionActionResponse,
    ExclusionRequest,
    ExclusionView,
    LoginRequest,
    MatchResponse,
    PairingView,
    ParticipantAdminView,
    ParticipantPublic,
    ParticipantSelfSummary,
    ProfileUpdateRequest,
    ResetPinResponse,
    RoomAdminResponse,
    RoomCreateRequest,
    RoomCreateResponse,
    RoomPublicResponse,
)
from app.security import (
    create_access_token,
    generate_admin_token,
    generate_room_code,
    hash_admin_token,
    hash_pin,
    verify_pin,
)
from app.services.matching import MatchingError, generate_derangement

router = APIRouter(prefix="/api/rooms", tags=["Rooms"])


def _generate_unique_room_code(db: Session) -> str:
    for _ in range(20):
        code = generate_room_code(7)
        exists = db.scalar(select(Room.id).where(Room.room_code == code))
        if exists is None:
            return code
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Could not generate a unique room code. Please retry.",
    )


def _build_pairings(participants: list[Participant]) -> list[PairingView]:
    by_id = {p.id: p for p in participants}
    pairings: list[PairingView] = []
    for giver in participants:
        if giver.assigned_to_id is not None and giver.assigned_to_id in by_id:
            receiver = by_id[giver.assigned_to_id]
            pairings.append(
                PairingView(
                    giver_id=giver.id,
                    giver_name=giver.name,
                    receiver_id=receiver.id,
                    receiver_name=receiver.name,
                    gift_status=giver.gift_status,
                )
            )
    return pairings


# ---------------------------------------------------------------------------
# Organizer Endpoints
# ---------------------------------------------------------------------------


@router.post("", response_model=RoomCreateResponse, status_code=status.HTTP_201_CREATED)
def create_room(
    payload: RoomCreateRequest,
    db: Annotated[Session, Depends(get_db)],
) -> RoomCreateResponse:
    room_code = _generate_unique_room_code(db)
    plain_admin_token = generate_admin_token()

    room = Room(
        room_code=room_code,
        name=payload.name,
        budget_cap=payload.budget_cap,
        currency=payload.currency,
        exchange_date=payload.exchange_date,
        admin_token=hash_admin_token(plain_admin_token),
        is_drawn=False,
    )
    db.add(room)
    db.flush()

    participants = [
        Participant(room_id=room.id, name=name)
        for name in payload.participant_names
    ]
    db.add_all(participants)
    db.commit()
    db.refresh(room)

    return RoomCreateResponse(
        id=room.id,
        room_code=room.room_code,
        name=room.name,
        budget_cap=room.budget_cap,
        currency=room.currency,
        exchange_date=room.exchange_date,
        is_drawn=room.is_drawn,
        admin_token=plain_admin_token,
        participant_count=len(participants),
        created_at=room.created_at,
    )


@router.get("/{room_code}/admin", response_model=RoomAdminResponse)
def get_room_admin_overview(
    room: Annotated[Room, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> RoomAdminResponse:
    loaded_room = db.scalar(
        select(Room)
        .options(
            selectinload(Room.participants),
            selectinload(Room.exclusions),
        )
        .where(Room.id == room.id)
    )
    assert loaded_room is not None

    participants_by_id = {p.id: p for p in loaded_room.participants}
    exclusions = [
        ExclusionView(
            id=exc.id,
            giver_id=exc.giver_id,
            giver_name=participants_by_id[exc.giver_id].name,
            receiver_id=exc.receiver_id,
            receiver_name=participants_by_id[exc.receiver_id].name,
        )
        for exc in loaded_room.exclusions
        if exc.giver_id in participants_by_id and exc.receiver_id in participants_by_id
    ]

    return RoomAdminResponse(
        id=loaded_room.id,
        room_code=loaded_room.room_code,
        name=loaded_room.name,
        budget_cap=loaded_room.budget_cap,
        currency=loaded_room.currency,
        exchange_date=loaded_room.exchange_date,
        is_drawn=loaded_room.is_drawn,
        created_at=loaded_room.created_at,
        participants=[
            ParticipantAdminView(
                id=p.id,
                name=p.name,
                is_claimed=p.is_claimed,
                has_profile=p.has_profile,
                gift_status=p.gift_status,
            )
            for p in loaded_room.participants
        ],
        exclusions=exclusions,
        pairings=_build_pairings(loaded_room.participants) if loaded_room.is_drawn else None,
    )


@router.post("/{room_code}/exclusions", response_model=ExclusionActionResponse)
def manage_exclusion(
    payload: ExclusionRequest,
    room: Annotated[Room, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> ExclusionActionResponse:
    if room.is_drawn:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Exclusions cannot be modified after the draw has already run.",
        )

    if payload.giver_id == payload.receiver_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Self-exclusions are already enforced automatically.",
        )

    giver = db.scalar(
        select(Participant).where(
            Participant.id == payload.giver_id,
            Participant.room_id == room.id,
        )
    )
    receiver = db.scalar(
        select(Participant).where(
            Participant.id == payload.receiver_id,
            Participant.room_id == room.id,
        )
    )
    if giver is None or receiver is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="One or both participants were not found in this room.",
        )

    existing = db.scalar(
        select(Exclusion).where(
            Exclusion.room_id == room.id,
            Exclusion.giver_id == payload.giver_id,
            Exclusion.receiver_id == payload.receiver_id,
        )
    )

    if payload.action == "remove":
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Exclusion rule not found.",
            )
        db.delete(existing)
        db.commit()
        return ExclusionActionResponse(status="removed", exclusion=None)

    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This exclusion rule already exists.",
        )

    exclusion = Exclusion(
        room_id=room.id,
        giver_id=giver.id,
        receiver_id=receiver.id,
    )
    db.add(exclusion)
    db.commit()
    db.refresh(exclusion)

    return ExclusionActionResponse(
        status="added",
        exclusion=ExclusionView(
            id=exclusion.id,
            giver_id=giver.id,
            giver_name=giver.name,
            receiver_id=receiver.id,
            receiver_name=receiver.name,
        ),
    )


@router.delete(
    "/{room_code}/exclusions/{exclusion_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_exclusion(
    exclusion_id: uuid.UUID,
    room: Annotated[Room, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> None:
    if room.is_drawn:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Exclusions cannot be modified after the draw has already run.",
        )

    exclusion = db.scalar(
        select(Exclusion).where(
            Exclusion.id == exclusion_id,
            Exclusion.room_id == room.id,
        )
    )
    if exclusion is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Exclusion rule not found.",
        )

    db.delete(exclusion)
    db.commit()


@router.post(
    "/{room_code}/participants/{participant_id}/reset-pin",
    response_model=ResetPinResponse,
)
def reset_participant_pin(
    participant_id: uuid.UUID,
    room: Annotated[Room, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> ResetPinResponse:
    participant = db.scalar(
        select(Participant).where(
            Participant.id == participant_id,
            Participant.room_id == room.id,
        )
    )
    if participant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Participant not found in this room.",
        )

    participant.pin_hash = None
    participant.is_claimed = False
    db.commit()
    db.refresh(participant)

    return ResetPinResponse(
        participant_id=participant.id,
        name=participant.name,
        is_claimed=participant.is_claimed,
    )


@router.post("/{room_code}/draw", response_model=DrawResponse)
def run_draw(
    room: Annotated[Room, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> DrawResponse:
    if room.is_drawn:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The draw has already been completed for this room.",
        )

    participants = list(
        db.scalars(
            select(Participant)
            .where(Participant.room_id == room.id)
            .order_by(Participant.name)
        )
    )
    exclusions = list(
        db.scalars(select(Exclusion).where(Exclusion.room_id == room.id))
    )
    excluded_pairs = {(e.giver_id, e.receiver_id) for e in exclusions}

    try:
        assignment = generate_derangement(
            [p.id for p in participants],
            excluded_pairs=excluded_pairs,
        )
    except MatchingError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    for participant in participants:
        participant.assigned_to_id = assignment[participant.id]
    room.is_drawn = True

    db.commit()

    return DrawResponse(
        is_drawn=True,
        pairings=_build_pairings(participants),
    )


# ---------------------------------------------------------------------------
# Participant Endpoints (Public Room + PIN-Protected Personal Actions)
# ---------------------------------------------------------------------------


@router.get("/{room_code}", response_model=RoomPublicResponse)
def get_room_public(
    room: Annotated[Room, Depends(get_room_or_404)],
    db: Annotated[Session, Depends(get_db)],
) -> RoomPublicResponse:
    participants = list(
        db.scalars(
            select(Participant)
            .where(Participant.room_id == room.id)
            .order_by(Participant.name)
        )
    )
    return RoomPublicResponse(
        room_code=room.room_code,
        name=room.name,
        budget_cap=room.budget_cap,
        currency=room.currency,
        exchange_date=room.exchange_date,
        is_drawn=room.is_drawn,
        participants=[ParticipantPublic.model_validate(p) for p in participants],
    )


@router.post("/{room_code}/claim", response_model=AuthTokenResponse)
def claim_participant(
    payload: ClaimRequest,
    room: Annotated[Room, Depends(get_room_or_404)],
    db: Annotated[Session, Depends(get_db)],
) -> AuthTokenResponse:
    participant = db.scalar(
        select(Participant).where(
            Participant.id == payload.participant_id,
            Participant.room_id == room.id,
        )
    )
    if participant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Participant not found in this room.",
        )

    if participant.is_claimed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This name has already been claimed. Please log in with your PIN.",
        )

    participant.pin_hash = hash_pin(payload.pin)
    participant.is_claimed = True
    db.commit()
    db.refresh(participant)

    token = create_access_token(participant.id, room.room_code)
    return AuthTokenResponse(
        access_token=token,
        participant=ParticipantSelfSummary.model_validate(participant),
    )


@router.post("/{room_code}/login", response_model=AuthTokenResponse)
def login_participant(
    payload: LoginRequest,
    room: Annotated[Room, Depends(get_room_or_404)],
    db: Annotated[Session, Depends(get_db)],
) -> AuthTokenResponse:
    participant = db.scalar(
        select(Participant).where(
            Participant.id == payload.participant_id,
            Participant.room_id == room.id,
        )
    )
    if participant is None or not participant.is_claimed or not participant.pin_hash:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid participant or PIN.",
        )

    if not verify_pin(payload.pin, participant.pin_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid participant or PIN.",
        )

    token = create_access_token(participant.id, room.room_code)
    return AuthTokenResponse(
        access_token=token,
        participant=ParticipantSelfSummary.model_validate(participant),
    )


@router.get("/{room_code}/me/profile", response_model=ParticipantSelfSummary)
def get_my_profile(
    participant: Annotated[Participant, Depends(get_current_participant)],
) -> ParticipantSelfSummary:
    return ParticipantSelfSummary.model_validate(participant)


@router.put("/{room_code}/me/profile", response_model=ParticipantSelfSummary)
def update_my_profile(
    payload: ProfileUpdateRequest,
    participant: Annotated[Participant, Depends(get_current_participant)],
    db: Annotated[Session, Depends(get_db)],
) -> ParticipantSelfSummary:
    participant.vibe_tags = payload.vibe_tags
    participant.hard_nos = payload.hard_nos
    participant.one_liner = payload.one_liner
    if payload.gift_status is not None:
        participant.gift_status = payload.gift_status

    db.commit()
    db.refresh(participant)
    return ParticipantSelfSummary.model_validate(participant)


@router.get("/{room_code}/me/match", response_model=MatchResponse)
def get_my_match(
    room: Annotated[Room, Depends(get_room_or_404)],
    participant: Annotated[Participant, Depends(get_current_participant)],
    db: Annotated[Session, Depends(get_db)],
) -> MatchResponse:
    if not room.is_drawn or participant.assigned_to_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The draw has not been run yet.",
        )

    receiver = db.scalar(
        select(Participant).where(
            Participant.id == participant.assigned_to_id,
            Participant.room_id == room.id,
        )
    )
    if receiver is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned match not found.",
        )

    return MatchResponse(
        name=receiver.name,
        vibe_tags=receiver.vibe_tags,
        hard_nos=receiver.hard_nos,
        one_liner=receiver.one_liner,
        budget_cap=room.budget_cap,
        currency=room.currency,
    )
