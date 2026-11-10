"""Shared API configuration loading helpers."""

from pathlib import Path

from dotenv import load_dotenv

API_ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = API_ROOT / ".env"


def load_environment() -> None:
    """Load the API-local env file, then fall back to the current directory."""
    load_dotenv(dotenv_path=ENV_FILE)
    load_dotenv()
