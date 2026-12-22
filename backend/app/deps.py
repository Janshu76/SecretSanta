import uuid
from typing import Annotated

import jwt
from fastapi import Depends, Header, HTTPException, Path, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Participant, Room
from app.security import decode_access_token, verify_admin_token

_bearer_scheme = HTTPBearer(auto_error=False)


def get_room_or_404(
    room_code: Annotated[str, Path(min_length=1, max_length=12)],
    db: Annotated[Session, Depends(get_db)],
) -> Room:
    normalized = room_code.strip().upper()
    room = db.scalar(select(Room).where(Room.room_code == normalized))
    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found.",
        )
    return room


def require_admin(
    room: Annotated[Room, Depends(get_room_or_404)],
    x_admin_token: Annotated[str | None, Header(alias="X-Admin-Token")] = None,
    admin_token: Annotated[str | None, Query(alias="admin_token")] = None,
) -> Room:
    token = x_admin_token or admin_token
    if not token or not verify_admin_token(token, room.admin_token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid or missing admin token.",
        )
    return room


def get_current_participant(
    room: Annotated[Room, Depends(get_room_or_404)],
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)],
    db: Annotated[Session, Depends(get_db)],
) -> Participant:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(credentials.credentials)
        participant_id = uuid.UUID(payload["sub"])
        token_room_code = str(payload["room"]).upper()
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    if token_room_code != room.room_code:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Session token does not belong to this room.",
        )

    participant = db.scalar(
        select(Participant).where(
            Participant.id == participant_id,
            Participant.room_id == room.id,
        )
    )
    if participant is None or not participant.is_claimed:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Participant session is no longer valid. Please claim or log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return participant
