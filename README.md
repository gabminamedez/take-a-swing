# web-template

A template repository for web-based applications:

- **Next.js** frontend
- **FastAPI** backend
- **PostgreSQL** database

## About

| Folder                         | What it is                                                                  |
| ------------------------------ | --------------------------------------------------------------------------- |
| [`app/ui`](app/ui/README.md)   | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, NextAuth v4 |
| [`app/api`](app/api/README.md) | FastAPI, SQLAlchemy 2, Alembic, Argon2 password hashing                     |
| `app/docker-compose.yaml`      | Local PostgreSQL                                                            |

Pages included: landing (`/`), `/about`, `/sign-in`, `/sign-up`, `/dashboard` (signed-in only), an error page and a 404 page.

## Setup

### Prerequisites

| Tool                    | Version                         | Purpose                             |
| ----------------------- | ------------------------------- | ----------------------------------- |
| Python                  | 3.12.12 (see `.python-version`) | API                                 |
| Node.js                 | 24.14.0 (see `.nvmrc`)          | UI                                  |
| uv                      | 0.10.11                         | Python packages (`app/api/uv.lock`) |
| Docker & Docker Compose | Latest                          | PostgreSQL                          |
| Make                    | -                               | Task runner                         |

Install the runtimes with the version managers below. Run these from the repository root:

```bash
# Python via pyenv (https://github.com/pyenv/pyenv), reads .python-version
pyenv install

# Node.js via nvm (https://github.com/nvm-sh/nvm), reads .nvmrc
nvm install
nvm use

# uv (https://docs.astral.sh/uv/getting-started/installation/)
curl -LsSf https://astral.sh/uv/0.10.11/install.sh | sh
```

Docker and Make come from your OS package manager (for example Docker Desktop and the Xcode Command Line Tools on macOS).

### 1. Database setup

Go to the API's directory and spin up the database:

```bash
cd app/api
make db
```

This starts PostgreSQL on port 5432 with two databases: `app-db` (the app) and `test-db` (spare, for integration
tests). `make db-down` stops it.

### 2. API setup

While in the API folder, create the API's `.env` and fill in the necessary values:

```bash
cp .env.sample .env
```

The API refuses to start if `NEXTAUTH_SECRET` or `DATABASE_URL` is missing.

Install the Python dependencies (once per machine / lock change):

```bash
uv sync
```

With the database up, start the API in its own terminal:

```bash
make api
```

### 3. UI setup

Create the UI's `.env` and fill in the necessary values:

```bash
cd app/ui && cp .env.sample .env
```

Then start the UI in its own terminal:

```bash
make ui
```

Open http://localhost:3000, sign up, and you land on the dashboard.

## Everyday commands

From `app/api/`:

| Command                           | What it does                                         |
| --------------------------------- | ---------------------------------------------------- |
| `uv run pytest`                   | API tests (in-memory SQLite, no database needed)     |
| `make db-migrate`                 | Apply pending Alembic migrations                     |
| `make db-migration m="add posts"` | Autogenerate an Alembic migration from model changes |
| `make lock` / `make sync`         | Refresh `uv.lock` / install it into `.venv`          |
| `make docker-img` / `make docker` | Build / run the API image (uses `.env`)              |

From `app/ui/`:

| Command                           | What it does                             |
| --------------------------------- | ---------------------------------------- |
| `make typecheck` / `make lint`    | TypeScript / ESLint checks               |
| `make build`                      | Production build                         |
| `make check`                      | Typecheck, lint and build (what CI runs) |
| `make docker-img` / `make docker` | Build / run the UI image (uses `.env`)   |
| `make clean-cache`                | Remove `.next` build output              |

## How auth works

1. **Sign up**: the sign-up page posts to the Next route `/api/register`, which calls the API's
   `POST /api/auth/register`. The API stores the user with an Argon2 password hash. The page then signs in.
2. **Sign in**: NextAuth's credentials provider (`app/ui/src/config/auth.ts`) calls `POST /api/auth/verify`.
   On success NextAuth keeps `{id, email, name}` in an encrypted JWT cookie (30-day session).
3. **Protected pages**: `app/ui/src/proxy.ts` redirects signed-out visitors away from `/dashboard`, and server
   components call `requireServerSession()`.
4. **Protected API calls**: Next server code forwards the raw session token in a `Token` header
   (`app/ui/src/clients/api.ts`). FastAPI decrypts it with `NEXTAUTH_SECRET` and routes depend on
   `get_current_user` (`app/api/helpers/auth/dependencies.py`).

The browser never talks to the API directly; everything goes through Next.js server code.

**Not included yet**: login rate limiting, email verification and password reset. Add rate limiting before
exposing sign-in publicly.

## CI

`.github/workflows/test-api.yaml` (uv lock check, pytest) and `lint-test-ui.yaml` (typecheck, lint,
build) run on pull requests that touch their folder.

## Starting a new project from this template

1. Rename `PROJECT_NAME` in `app/api/.env.sample` and the titles in `app/ui/src/app/layout.tsx` and `app/ui/src/components/header.tsx`.
2. Rename the Docker image tags in `app/api/Makefile` (`web-template-api`) and `app/ui/Makefile` (`web-template-ui`).
3. Rename `name` and `container_name` in `app/docker-compose.yaml`. The project name sets the Docker Desktop group and the volume name, so two projects with the same name would share one database volume.
4. Replace the landing and about page copy.
