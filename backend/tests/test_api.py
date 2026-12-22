import random
import uuid
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.services.matching import MatchingError, generate_derangement


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def _create_room(
    client: TestClient,
    names: list[str] | None = None,
    budget_cap: float = 500,
) -> dict:
    payload = {
        "name": "Winter Party 2026",
        "budget_cap": budget_cap,
        "currency": "INR",
        "exchange_date": "2026-12-25",
        "participant_names": names or ["Alice", "Bob", "Charlie", "Diana"],
    }
    resp = client.post("/api/rooms", json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()


def _participant_map(client: TestClient, room_code: str) -> dict[str, dict]:
    resp = client.get(f"/api/rooms/{room_code}")
    assert resp.status_code == 200
    return {p["name"]: p for p in resp.json()["participants"]}


def _claim(client: TestClient, room_code: str, participant_id: str, pin: str) -> dict:
    resp = client.post(
        f"/api/rooms/{room_code}/claim",
        json={"participant_id": participant_id, "pin": pin},
    )
    assert resp.status_code == 200, resp.text
    return resp.json()


# ---------------------------------------------------------------------------
# Unit tests: Derangement matching algorithm
# ---------------------------------------------------------------------------


def test_derangement_never_matches_self() -> None:
    ids = [uuid.uuid4() for _ in range(8)]
    rng = random.Random(42)
    for _ in range(100):
        mapping = generate_derangement(ids, rng=rng)
        assert set(mapping.keys()) == set(ids)
        assert set(mapping.values()) == set(ids)
        for giver, receiver in mapping.items():
            assert giver != receiver


def test_derangement_respects_exclusions() -> None:
    a, b, c, d = (uuid.uuid4() for _ in range(4))
    ids = [a, b, c, d]
    # Bidirectional exclusion between a<->b and a->c forces a->d
    exclusions = {(a, b), (b, a), (a, c)}
    rng = random.Random(7)
    for _ in range(50):
        mapping = generate_derangement(ids, excluded_pairs=exclusions, rng=rng)
        assert mapping[a] == d
        for giver, receiver in mapping.items():
            assert giver != receiver
            assert (giver, receiver) not in exclusions


def test_derangement_raises_when_impossible() -> None:
    a, b, c = (uuid.uuid4() for _ in range(3))
    # 'a' cannot give to anyone
    with pytest.raises(MatchingError):
        generate_derangement([a, b, c], excluded_pairs={(a, b), (a, c)})

    # Too few participants
    with pytest.raises(MatchingError):
        generate_derangement([a])


# ---------------------------------------------------------------------------
# API tests: Health & Room Lifecycle
# ---------------------------------------------------------------------------


def test_health_endpoint(client: TestClient) -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_draw_no_self_matches_and_respects_exclusions(client: TestClient) -> None:
    room = _create_room(client, ["Alice", "Bob", "Charlie", "Diana"])
    room_code = room["room_code"]
    admin_headers = {"X-Admin-Token": room["admin_token"]}
    pmap = _participant_map(client, room_code)

    # Add exclusions: Alice cannot give to Bob or Charlie -> Alice MUST get Diana
    for target in ("Bob", "Charlie"):
        resp = client.post(
            f"/api/rooms/{room_code}/exclusions",
            headers=admin_headers,
            json={
                "giver_id": pmap["Alice"]["id"],
                "receiver_id": pmap[target]["id"],
                "action": "add",
            },
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "added"

    # Remove and re-add Bob exclusion to verify removal works
    resp = client.post(
        f"/api/rooms/{room_code}/exclusions",
        headers=admin_headers,
        json={
            "giver_id": pmap["Alice"]["id"],
            "receiver_id": pmap["Bob"]["id"],
            "action": "remove",
        },
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "removed"

    resp = client.post(
        f"/api/rooms/{room_code}/exclusions",
        headers=admin_headers,
        json={
            "giver_id": pmap["Alice"]["id"],
            "receiver_id": pmap["Bob"]["id"],
            "action": "add",
        },
    )
    assert resp.status_code == 200

    # Admin overview before draw hides pairings
    overview_before = client.get(f"/api/rooms/{room_code}/admin", headers=admin_headers)
    assert overview_before.status_code == 200
    assert overview_before.json()["pairings"] is None
    assert len(overview_before.json()["exclusions"]) == 2

    # Run draw
    draw_resp = client.post(f"/api/rooms/{room_code}/draw", headers=admin_headers)
    assert draw_resp.status_code == 200, draw_resp.text
    draw_data = draw_resp.json()
    assert draw_data["is_drawn"] is True

    pairings = draw_data["pairings"]
    assert len(pairings) == 4
    givers = {p["giver_id"] for p in pairings}
    receivers = {p["receiver_id"] for p in pairings}
    assert givers == receivers
    for p in pairings:
        assert p["giver_id"] != p["receiver_id"]
        if p["giver_name"] == "Alice":
            assert p["receiver_name"] == "Diana"

    # Re-running draw fails gracefully with 400
    second_draw = client.post(f"/api/rooms/{room_code}/draw", headers=admin_headers)
    assert second_draw.status_code == 400


def test_impossible_exclusions_draw_returns_400(client: TestClient) -> None:
    room = _create_room(client, ["Alice", "Bob", "Charlie"])
    room_code = room["room_code"]
    admin_headers = {"X-Admin-Token": room["admin_token"]}
    pmap = _participant_map(client, room_code)

    for target in ("Bob", "Charlie"):
        resp = client.post(
            f"/api/rooms/{room_code}/exclusions",
            headers=admin_headers,
            json={
                "giver_id": pmap["Alice"]["id"],
                "receiver_id": pmap[target]["id"],
            },
        )
        assert resp.status_code == 200

    draw_resp = client.post(f"/api/rooms/{room_code}/draw", headers=admin_headers)
    assert draw_resp.status_code == 400
    assert "No valid matching" in draw_resp.json()["detail"]


def test_privacy_and_auth_boundaries(client: TestClient) -> None:
    room_a = _create_room(client, ["Alice", "Bob", "Charlie"])
    room_b = _create_room(client, ["Xander", "Yara", "Zoe"])
    code_a = room_a["room_code"]
    code_b = room_b["room_code"]
    admin_headers_a = {"X-Admin-Token": room_a["admin_token"]}

    pmap_a = _participant_map(client, code_a)
    pmap_b = _participant_map(client, code_b)

    # Claim Alice and Bob in room A, fill Alice's profile
    alice_auth = _claim(client, code_a, pmap_a["Alice"]["id"], "1234")
    bob_auth = _claim(client, code_a, pmap_a["Bob"]["id"], "5678")
    alice_headers = {"Authorization": f"Bearer {alice_auth['access_token']}"}
    bob_headers = {"Authorization": f"Bearer {bob_auth['access_token']}"}

    profile_resp = client.put(
        f"/api/rooms/{code_a}/me/profile",
        headers=alice_headers,
        json={
            "vibe_tags": ["Snacks", "Cozy", "Tech/Desk"],
            "hard_nos": ["No Mugs", "Peanut allergy"],
            "one_liner": "Been eyeing a nice desk mat lately!",
            "gift_status": "browsing",
        },
    )
    assert profile_resp.status_code == 200

    # Public room endpoint leaks NO private profile fields or pairings
    public_resp = client.get(f"/api/rooms/{code_a}")
    assert public_resp.status_code == 200
    for p in public_resp.json()["participants"]:
        assert set(p.keys()) == {"id", "name", "is_claimed"}

    # Participant CANNOT access admin endpoint (even with their Bearer JWT or bogus token)
    assert client.get(f"/api/rooms/{code_a}/admin").status_code == 403
    assert client.get(f"/api/rooms/{code_a}/admin", headers=alice_headers).status_code == 403
    assert (
        client.get(f"/api/rooms/{code_a}/admin", headers={"X-Admin-Token": "wrong"}).status_code
        == 403
    )

    # Cross-room access: Room A token cannot access Room B endpoints
    assert client.get(f"/api/rooms/{code_b}/me/match", headers=alice_headers).status_code == 403
    assert client.put(
        f"/api/rooms/{code_b}/me/profile",
        headers=alice_headers,
        json={"vibe_tags": ["Funny"]},
    ).status_code == 403

    # Also cannot access Room B admin with Room A admin token
    assert client.get(f"/api/rooms/{code_b}/admin", headers=admin_headers_a).status_code == 403

    # Admin token works via query param too
    assert (
        client.get(f"/api/rooms/{code_a}/admin?admin_token={room_a['admin_token']}").status_code
        == 200
    )

    # Match before draw returns 403
    assert client.get(f"/api/rooms/{code_a}/me/match", headers=alice_headers).status_code == 403

    # Run draw and verify each participant only sees their own assigned match
    draw_resp = client.post(f"/api/rooms/{code_a}/draw", headers=admin_headers_a)
    assert draw_resp.status_code == 200
    pairings_by_giver = {p["giver_name"]: p["receiver_name"] for p in draw_resp.json()["pairings"]}

    alice_match = client.get(f"/api/rooms/{code_a}/me/match", headers=alice_headers)
    assert alice_match.status_code == 200
    alice_match_data = alice_match.json()
    assert alice_match_data["name"] == pairings_by_giver["Alice"]
    assert alice_match_data["name"] != "Alice"
    assert set(alice_match_data.keys()) == {
        "name",
        "vibe_tags",
        "hard_nos",
        "one_liner",
        "budget_cap",
        "currency",
    }

    bob_match = client.get(f"/api/rooms/{code_a}/me/match", headers=bob_headers)
    assert bob_match.status_code == 200
    assert bob_match.json()["name"] == pairings_by_giver["Bob"]
    assert bob_match.json()["name"] != alice_match_data["name"]

    # Confirm Room B is completely unaffected
    assert pmap_b["Xander"]["is_claimed"] is False


def test_pin_claim_login_reset_and_validation(client: TestClient) -> None:
    room = _create_room(client, ["Alice", "Bob", "Charlie"])
    code = room["room_code"]
    admin_headers = {"X-Admin-Token": room["admin_token"]}
    alice_id = _participant_map(client, code)["Alice"]["id"]

    # Claim with invalid PIN format fails
    bad_pin = client.post(
        f"/api/rooms/{code}/claim",
        json={"participant_id": alice_id, "pin": "12ab"},
    )
    assert bad_pin.status_code == 422

    # Claim succeeds
    auth = _claim(client, code, alice_id, "2468")
    headers = {"Authorization": f"Bearer {auth['access_token']}"}

    # Re-claim fails with 409
    duplicate = client.post(
        f"/api/rooms/{code}/claim",
        json={"participant_id": alice_id, "pin": "9999"},
    )
    assert duplicate.status_code == 409

    # Wrong PIN login fails with 401
    wrong_login = client.post(
        f"/api/rooms/{code}/login",
        json={"participant_id": alice_id, "pin": "0000"},
    )
    assert wrong_login.status_code == 401

    # Valid PIN login succeeds
    good_login = client.post(
        f"/api/rooms/{code}/login",
        json={"participant_id": alice_id, "pin": "2468"},
    )
    assert good_login.status_code == 200

    # Profile validation: max 3 vibe tags, max 100 char one-liner
    assert (
        client.put(
            f"/api/rooms/{code}/me/profile",
            headers=headers,
            json={"vibe_tags": ["A", "B", "C", "D"]},
        ).status_code
        == 422
    )
    assert (
        client.put(
            f"/api/rooms/{code}/me/profile",
            headers=headers,
            json={"one_liner": "x" * 101},
        ).status_code
        == 422
    )

    # Admin resets PIN -> old JWT is invalidated & Alice can re-claim
    reset_resp = client.post(
        f"/api/rooms/{code}/participants/{alice_id}/reset-pin",
        headers=admin_headers,
    )
    assert reset_resp.status_code == 200
    assert reset_resp.json()["is_claimed"] is False

    assert client.get(f"/api/rooms/{code}/me/profile", headers=headers).status_code == 401

    reclaim = _claim(client, code, alice_id, "1357")
    assert reclaim["participant"]["is_claimed"] is True
