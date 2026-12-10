# API (`app/api`)

FastAPI service backed by PostgreSQL (SQLAlchemy 2 + Alembic).

| Path | Purpose |
|------|---------|
| `main.py` | App setup: CORS, exception handlers, routers under `/api` |
| `settings/` | Environment settings. Loads `app/api/.env` when `ENV=local` |
| `clients/` | Database engine and session |
| `helpers/` | Logging, env loading, auth helpers |
| `models/` | SQLAlchemy models |
| `schema/` | Pydantic request/response models |
| `routes/` | Route modules, one folder per feature |
| `alembic/` | Migrations |
| `tests/` | Pytest suite (uses in-memory SQLite, no Postgres needed) |

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/api/status` | public | Health check |
| POST | `/api/auth/register` | public | Create a user |
| POST | `/api/auth/verify` | public | Check email + password (called by NextAuth) |
| GET | `/api/users/me` | NextAuth token | The signed-in user |

Interactive docs: http://localhost:8000/docs

## Auth

The UI owns the session (NextAuth, JWT strategy). When a Next.js server route calls the API on behalf of a
signed-in user it forwards the encrypted NextAuth token in a `Token` header. `helpers/auth/nextauth.py`
decrypts it with the shared `NEXTAUTH_SECRET`, and `helpers/auth/dependencies.py` exposes
`get_current_user` for routes to depend on:

```python
@router.get("/something")
def something(user: User = Depends(get_current_user)): ...
```

Passwords are hashed with Argon2 (`helpers/auth/passwords.py`).

## Adding a feature

1. Add a model in `models/` and import it in `models/__init__.py`.
2. `cd app/api && make db-migration m="add <thing>"`, review the file in `alembic/versions/`.
3. Add schemas in `schema/` and a router in `routes/<feature>/routes.py`.
4. Include the router in `routes/__init__.py`.
5. Add tests under `tests/`.
