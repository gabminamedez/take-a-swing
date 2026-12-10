from pathlib import Path

from dotenv import load_dotenv

# app/api/.env, resolved from this file so it works from any working directory
API_ENV_PATH = Path(__file__).resolve().parents[1] / ".env"


def load_api_env() -> None:
    """Load app/api/.env if it exists. Variables already set in the environment win."""
    if API_ENV_PATH.exists():
        load_dotenv(API_ENV_PATH)
