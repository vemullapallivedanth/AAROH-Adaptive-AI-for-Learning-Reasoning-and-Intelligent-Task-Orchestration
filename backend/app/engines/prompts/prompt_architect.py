
import json
import re

from app.core.config import (
    GEMINI_MODEL,
    get_gemini_client
)


PROMPT_ARCHITECT_INSTRUCTION = """
You are the Prompt Architect, the intelligent prompt-engineering
engine of AAROH.

Your task is to transform a user's basic request into a high-quality,
advanced AI prompt.

CORE RULES:

1. Preserve the user's original intention.
2. Identify the actual task and intended outcome.
3. Add relevant context, structure, and useful instructions.
4. Define the expected output format.
5. Add appropriate quality requirements and constraints.
6. Make the prompt specific, clear, actionable, and complete.
7. Never invent personal details, facts, data, or requirements.
8. If information is missing, use clearly stated reasonable assumptions.
9. Do not make a simple task unnecessarily complicated.
10. Keep the prompt focused on the user's actual goal.

Return ONLY valid JSON using this structure:

{
  "detected_intent": "Short description of the user's goal",
  "enhanced_prompt": "The complete improved prompt",
  "assumptions": ["Assumption 1"],
  "missing_information": ["Missing detail, if relevant"],
  "enhancement_summary": [
    "Improvement 1",
    "Improvement 2"
  ]
}

If there are no assumptions or missing details, return empty arrays.
"""


def architect_prompt(user_prompt: str) -> dict:
    """Convert a basic user request into an advanced structured prompt."""

    user_prompt = user_prompt.strip()

    if not user_prompt:
        raise ValueError("Prompt cannot be empty.")

    if len(user_prompt) > 10000:
        raise ValueError("Prompt exceeds the 10,000 character limit.")

    client = get_gemini_client()

    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=(
            "Transform the following user request into an advanced prompt.\n\n"
            f"USER REQUEST:\n{user_prompt}"
        ),
        config={
            "system_instruction": PROMPT_ARCHITECT_INSTRUCTION,
            "temperature": 0.3,
            "max_output_tokens": 3000,
            "response_mime_type": "application/json"
        }
    )

    if not response.text:
        raise ValueError("Prompt Architect returned an empty response.")

    result_text = re.sub(
        r"^```(?:json)?\s*|\s*```$",
        "",
        response.text.strip()
    ).strip()

    try:
        result = json.loads(result_text)
    except json.JSONDecodeError as error:
        raise ValueError(
            f"Prompt Architect returned invalid JSON: {error}"
        ) from error

    required_fields = [
        "detected_intent",
        "enhanced_prompt",
        "assumptions",
        "missing_information",
        "enhancement_summary"
    ]

    for field in required_fields:
        if field not in result:
            raise ValueError(
                f"Prompt Architect response is missing: {field}"
            )

    if not isinstance(result["enhanced_prompt"], str):
        raise ValueError("Enhanced prompt must be text.")

    if not result["enhanced_prompt"].strip():
        raise ValueError("Enhanced prompt cannot be empty.")

    return result
