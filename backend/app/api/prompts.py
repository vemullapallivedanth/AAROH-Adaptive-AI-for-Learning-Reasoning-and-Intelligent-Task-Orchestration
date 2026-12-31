
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.engines.prompts.prompt_architect import architect_prompt
from app.engines.prompts.prompt_evaluator import evaluate_prompt
from app.engines.prompts.prompt_optimizer import optimize_prompt


router = APIRouter(
    prefix="/api",
    tags=["Prompt Engineering"]
)

QUALITY_THRESHOLD = 90
MAX_OPTIMIZATION_ATTEMPTS = 3


class PromptEnhanceRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=10000)


class PromptEnhanceResponse(BaseModel):
    original_prompt: str
    detected_intent: str
    enhanced_prompt: str
    assumptions: list[str]
    missing_information: list[str]
    enhancement_summary: list[str]
    evaluation: dict
    optimization_attempts: int
    optimization_history: list[dict]
    quality_target_reached: bool


@router.post(
    "/prompt/enhance",
    response_model=PromptEnhanceResponse
)
def enhance_prompt(request: PromptEnhanceRequest):

    try:
        # STAGE 1: Create the advanced prompt.
        architecture = architect_prompt(request.prompt)

        current_prompt = architecture["enhanced_prompt"]

        # STAGE 2: Evaluate the initial enhanced prompt.
        current_evaluation = evaluate_prompt(current_prompt)

        best_prompt = current_prompt
        best_evaluation = current_evaluation

        optimization_history = []
        optimization_attempts = 0

        # STAGE 3: Optimize when the quality target is not reached.
        while (
            best_evaluation["overall_score"] < QUALITY_THRESHOLD
            and optimization_attempts < MAX_OPTIMIZATION_ATTEMPTS
        ):

            optimization_attempts += 1

            optimization = optimize_prompt(
                original_prompt=request.prompt,
                enhanced_prompt=best_prompt,
                evaluation=best_evaluation
            )

            candidate_prompt = optimization["optimized_prompt"]

            # Prevent unnecessary evaluation of an unchanged prompt.
            if candidate_prompt.strip() == best_prompt.strip():
                optimization_history.append({
                    "attempt": optimization_attempts,
                    "changes_made": optimization["changes_made"],
                    "score": best_evaluation["overall_score"],
                    "accepted": False,
                    "reason": "Optimizer made no prompt changes."
                })
                break

            # STAGE 4: Evaluate the optimized prompt.
            candidate_evaluation = evaluate_prompt(candidate_prompt)

            candidate_score = candidate_evaluation["overall_score"]
            previous_score = best_evaluation["overall_score"]

            accepted = candidate_score > previous_score

            optimization_history.append({
                "attempt": optimization_attempts,
                "changes_made": optimization["changes_made"],
                "score": candidate_score,
                "previous_score": previous_score,
                "accepted": accepted
            })

            # Keep the best-performing version.
            if accepted:
                best_prompt = candidate_prompt
                best_evaluation = candidate_evaluation

            # Stop if the target is reached.
            if best_evaluation["overall_score"] >= QUALITY_THRESHOLD:
                break

            # Stop if optimization did not improve quality.
            if not accepted:
                break

        # STAGE 5: Return the best prompt.
        return PromptEnhanceResponse(
            original_prompt=request.prompt,
            detected_intent=architecture["detected_intent"],
            enhanced_prompt=best_prompt,
            assumptions=architecture["assumptions"],
            missing_information=architecture["missing_information"],
            enhancement_summary=architecture["enhancement_summary"],
            evaluation=best_evaluation,
            optimization_attempts=optimization_attempts,
            optimization_history=optimization_history,
            quality_target_reached=(
                best_evaluation["overall_score"] >= QUALITY_THRESHOLD
            )
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("AAROH Prompt Pipeline Error:", repr(error))

        raise HTTPException(
            status_code=502,
            detail="Prompt pipeline failed. Check the backend terminal."
        )
