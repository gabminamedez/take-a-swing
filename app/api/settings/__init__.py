import os
import re

from helpers.env_loader import load_api_env

ENV = os.environ.get("ENV", "local")
if ENV == "local":
    load_api_env()

LOG_LEVEL = os.environ.get("LOG_LEVEL", "DEBUG")
PROJECT_NAME = os.environ.get("PROJECT_NAME", "web-template")

CORS_ORIGINS = [origin.strip() for origin in os.environ.get("CORS_ORIGINS", "").split(",") if origin.strip()]

DATABASE_URL = os.environ.get("DATABASE_URL", "")
# Accept postgres:// and postgresql:// and point SQLAlchemy at psycopg2
DATABASE_URL_SQLALCHEMY = re.sub(r"^postgres(ql)?://", "postgresql+psycopg2://", DATABASE_URL)

NEXTAUTH_URL = os.environ.get("NEXTAUTH_URL", "http://localhost:3000")
NEXTAUTH_SECRET = os.environ.get("NEXTAUTH_SECRET", "")

PASSWORD_MIN_LENGTH = 8


def validate_settings() -> None:
    """Fail fast at startup when required settings are missing."""
    missing = [
        name for name, value in (("DATABASE_URL", DATABASE_URL), ("NEXTAUTH_SECRET", NEXTAUTH_SECRET)) if not value
    ]
    if missing:
        raise RuntimeError(
            f"Missing required environment variables: {', '.join(missing)}. "
            "Set them in app/api/.env (see app/api/.env.sample). "
            "NEXTAUTH_SECRET must be the same value as in app/ui/.env."
        )
