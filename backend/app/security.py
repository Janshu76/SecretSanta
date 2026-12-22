import hashlib
import hmac
import secrets
import uuid
from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

from app.config import settings

# Unambiguous uppercase alphanumeric characters (excludes 0/O, 1/I/L)
_ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
_JWT_ALGORITHM = "HS256"


def generate_room_code(length: int = 7) -> str:
    return "".join(secrets.choice(_ROOM_CODE_ALPHABET) for _ in range(length))


def generate_admin_token() -> str:
    return secrets.token_urlsafe(32)


def hash_admin_token(token: str) -> str:
    """Hash high-entropy admin token with SHA-256 before storing."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def verify_admin_token(plain_token: str, stored_hash: str) -> bool:
    candidate = hash_admin_token(plain_token)
    return hmac.compare_digest(candidate, stored_hash)


def hash_pin(pin: str) -> str:
    return bcrypt.hashpw(pin.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_pin(pin: str, pin_hash: str) -> bool:
    return bcrypt.checkpw(pin.encode("utf-8"), pin_hash.encode("utf-8"))


def create_access_token(participant_id: uuid.UUID, room_code: str) -> str:
    now = datetime.now(UTC)
    expire = now + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {
        "sub": str(participant_id),
        "room": room_code,
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=_JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    return jwt.decode(token, settings.secret_key, algorithms=[_JWT_ALGORITHM])
