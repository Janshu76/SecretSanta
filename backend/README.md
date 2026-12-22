# Secret Santa API ("Anti-Bad-Gift" Edition)

Lightweight, privacy-first REST API built with **Python 3.12**, **FastAPI**, **SQLAlchemy 2.0**, and **Pydantic v2**.

- Zero user accounts, emails, or OAuth.
- Shared room link (`room_code`) + self-set 4-digit PIN (hashed with `bcrypt`).
- Secret `admin_token` (stored as a SHA-256 digest) for organizer controls.
- Signed short-lived JWT Bearer tokens for participant actions.
- SQLite for local development, PostgreSQL-ready via `DATABASE_URL` (Neon / Supabase / Render).

## Quick Start (Local Development)

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env  # PowerShell: Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Interactive OpenAPI docs are available at `http://127.0.0.1:8000/docs`.

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./secretsanta.db` | SQLAlchemy DB URL. `postgres://` and `postgresql://` URLs are automatically normalized to `postgresql+psycopg://`. |
| `SECRET_KEY` | dev placeholder | Random secret used to sign participant JWTs. **Always set in production.** |
| `ALLOWED_ORIGINS` | `*` | Comma-separated CORS origins (e.g. `https://your-app.vercel.app`). |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `10080` | Participant JWT lifetime in minutes (default: 7 days). |

## API Endpoints

### Utility
- `GET /api/health` — Returns `{"status": "ok"}`.

### Organizer (`X-Admin-Token` header or `?admin_token=` query param)
- `POST /api/rooms` — Create a room and return `room_code` + secret `admin_token`.
- `GET /api/rooms/{room_code}/admin` — Room overview, claimed/profile status, exclusions, and (after draw) the master pairing map.
- `POST /api/rooms/{room_code}/exclusions` — Add or remove an exclusion pair (`action: "add" | "remove"`).
- `DELETE /api/rooms/{room_code}/exclusions/{exclusion_id}` — Remove an exclusion by ID.
- `POST /api/rooms/{room_code}/participants/{participant_id}/reset-pin` — Clear `pin_hash` and unclaim a participant so they can re-claim their name.
- `POST /api/rooms/{room_code}/draw` — Run the derangement matcher and lock `is_drawn = true`.

### Participant
- `GET /api/rooms/{room_code}` — Public room metadata + participant list (`id`, `name`, `is_claimed` only).
- `POST /api/rooms/{room_code}/claim` — Claim a name with a 4-digit PIN; returns a Bearer JWT.
- `POST /api/rooms/{room_code}/login` — Authenticate with `participant_id` + 4-digit PIN; returns a Bearer JWT.
- `GET /api/rooms/{room_code}/me/profile` — Fetch own gift card & `gift_status` (Bearer JWT).
- `PUT /api/rooms/{room_code}/me/profile` — Update own `vibe_tags` (max 3), `hard_nos`, `one_liner` (max 100 chars), and `gift_status` (Bearer JWT).
- `GET /api/rooms/{room_code}/me/match` — Once drawn, return only the assigned receiver's `name`, `vibe_tags`, `hard_nos`, `one_liner`, plus room `budget_cap` and `currency`.

## Running Tests

```bash
pytest -v
```
