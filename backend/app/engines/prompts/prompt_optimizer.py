
import json
import re

from app.core.config import (
    GEMINI_MODEL,
    get_gemini_client
)


OPTIMIZER_INSTRUCTION = """
You are the Prompt Optimizer of AAROH.

Your responsibility is to improve an already enhanced AI prompt
using its evaluation results.

OBJECTIVES:

1. Preserve the user's original intention.
2. Fix the weaknesses identified by the Prompt Evaluator.
3. Improve clarity, specificity and completeness.
4. Add missing context only when it can be reasonably inferred.
5. Improve output format instructions where necessary.
6. Preserve important user constraints.
7. Remove unnecessary repetition and ambiguity.
8. Do not invent facts, personal details or requirements.
9. Do not make simple tasks unnecessarily complicated.
10. Never change the task into something different.

Return ONLY valid JSON in this format:

{
    "optimized_prompt": "The complete improved prompt",
    "changes_made": [
        "Improvement 1",
        "Improvement 2"
    ],
    "remaining_limitations": [
        "Any important information still missing"
    ]
}

If no improvements are necessary, return the original prompt
and explain that no significant changes were needed.
"""


def optimize_prompt(
    original_prompt: str,
    enhanced_prompt: str,
    evaluation: dict
) -> dict:
    """Improve an enhanced prompt using evaluator feedback."""

    if not original_prompt or not original_prompt.strip():
        raise ValueError("Original prompt cannot be empty.")

    if not enhanced_prompt or not enhanced_prompt.strip():
        raise ValueError("Enhanced prompt cannot be empty.")

    if len(enhanced_prompt) > 15000:
        raise ValueError(
            "Enhanced prompt exceeds the 15,000 character limit."
        )

    if not isinstance(evaluation, dict):
        raise ValueError("Invalid prompt evaluation data.")

    client = get_gemini_client()

    input_data = {
        "original_prompt": original_prompt,
        "enhanced_prompt": enhanced_prompt,
        "evaluation_feedback": evaluation
    }

    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=(
            "Optimize the following prompt using the evaluation feedback.\n\n"
            + json.dumps(input_data, ensure_ascii=False)
        ),
        config={
            "system_instruction": OPTIMIZER_INSTRUCTION,
            "temperature": 0.2,
            "max_output_tokens": 3000,
            "response_mime_type": "application/json"
        }
    )

    if not response.text:
        raise ValueError(
            "Prompt Optimizer returned an empty response."
        )

    result_text = re.sub(
        r"^```(?:json)?\s*|\s*```$",
        "",
        response.text.strip()
    ).strip()

    try:
        result = json.loads(result_text)
    except json.JSONDecodeError as error:
        raise ValueError(
            f"Prompt Optimizer returned invalid JSON: {error}"
        ) from error

    optimized_prompt = result.get("optimized_prompt")

    if (
        not isinstance(optimized_prompt, str)
        or not optimized_prompt.strip()
    ):
        raise ValueError(
            "Optimizer returned an invalid optimized prompt."
        )

    changes_made = result.get("changes_made", [])
    remaining_limitations = result.get(
        "remaining_limitations", []
    )

    if not isinstance(changes_made, list):
        raise ValueError("Invalid changes_made response.")

    if not isinstance(remaining_limitations, list):
        raise ValueError("Invalid remaining_limitations response.")

    return {
        "optimized_prompt": optimized_prompt.strip(),
        "changes_made": changes_made,
        "remaining_limitations": remaining_limitations
    }
