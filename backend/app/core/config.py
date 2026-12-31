
import os

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

GEMINI_MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.5-flash-lite"
)


def get_gemini_client():
    """Create a Gemini client with bounded retries for temporary errors."""

    if not GEMINI_API_KEY:
        raise ValueError(
            "Gemini API key is not configured. "
            "Check the backend .env file."
        )

    retry_options = types.HttpRetryOptions(
        attempts=3,
        initial_delay=2.0,
        max_delay=10.0,
        exp_base=2.0,
        jitter=1.0,
        http_status_codes=[
            408,
            429,
            500,
            502,
            503,
            504
        ]
    )

    return genai.Client(
        api_key=GEMINI_API_KEY,
        http_options=types.HttpOptions(
            retry_options=retry_options
        )
    )
