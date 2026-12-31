
import json

from app.core.config import (
    GEMINI_MODEL,
    get_gemini_client
)


EVALUATOR_INSTRUCTION = """
You are the Prompt Evaluator of AAROH, an advanced AI prompt
quality assessment engine.

Evaluate the enhanced prompt using these six criteria:

1. Clarity: Is the task understandable?
2. Specificity: Are the instructions sufficiently detailed?
3. Context: Does it provide relevant background?
4. Constraints: Are limitations and requirements clear?
5. Output Format: Is the expected response format defined?
6. Completeness: Does it contain everything reasonably needed?

Give each criterion a score from 0 to 10.

Calculate the overall score as the average of the six scores,
multiplied by 10, rounded to the nearest integer.

Classification:
- 90–100: Excellent
- 75–89: Good
- 60–74: Needs Improvement
- Below 60: Poor

Return ONLY valid JSON in this structure:

{
  "scores": {
    "clarity": 0,
    "specificity": 0,
    "context": 0,
    "constraints": 0,
    "output_format": 0,
    "completeness": 0
  },
  "overall_score": 0,
  "classification": "Excellent",
  "strengths": [],
  "weaknesses": [],
  "improvement_suggestions": [],
  "is_ready": true
}

Be objective. Do not award high scores merely because
the prompt is long.

A prompt is ready when it is sufficiently clear, feasible,
and complete for its intended task.
"""


def evaluate_prompt(prompt: str) -> dict:
    """Evaluate the quality of an enhanced prompt."""

    if not prompt or not prompt.strip():
        raise ValueError("Prompt cannot be empty.")

    if len(prompt) > 15000:
        raise ValueError(
            "Prompt exceeds the 15,000 character limit."
        )

    client = get_gemini_client()

    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=f"Evaluate this enhanced prompt:\n\n{prompt}",
        config={
            "system_instruction": EVALUATOR_INSTRUCTION,
            "temperature": 0.2,
            "max_output_tokens": 2000,
            "response_mime_type": "application/json"
        }
    )

    if not response.text:
        raise ValueError(
            "Prompt Evaluator returned an empty response."
        )

    try:
        result = json.loads(response.text.strip())
    except json.JSONDecodeError as error:
        raise ValueError(
            f"Prompt Evaluator returned invalid JSON: {error}"
        ) from error

    required_scores = [
        "clarity",
        "specificity",
        "context",
        "constraints",
        "output_format",
        "completeness"
    ]

    scores = result.get("scores")

    if not isinstance(scores, dict):
        raise ValueError("Evaluator returned invalid scores.")

    for criterion in required_scores:
        score = scores.get(criterion)

        if (
            isinstance(score, bool)
            or not isinstance(score, (int, float))
            or not 0 <= score <= 10
        ):
            raise ValueError(
                f"Invalid score for {criterion}."
            )

    calculated_score = round(
        sum(scores[key] for key in required_scores) / 6 * 10
    )

    result["overall_score"] = calculated_score

    if calculated_score >= 90:
        result["classification"] = "Excellent"
    elif calculated_score >= 75:
        result["classification"] = "Good"
    elif calculated_score >= 60:
        result["classification"] = "Needs Improvement"
    else:
        result["classification"] = "Poor"

    return result
