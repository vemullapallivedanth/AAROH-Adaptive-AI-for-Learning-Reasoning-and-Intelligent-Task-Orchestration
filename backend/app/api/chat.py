
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
import traceback

from app.core.config import (
    GEMINI_MODEL,
    get_gemini_client
)

router = APIRouter(prefix="/api", tags=["AI Chat"])


# Request model
class ChatRequest(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=10000
    )


# Response model
class ChatResponse(BaseModel):
    reply: str
    model: str


# AI system instructions
SYSTEM_INSTRUCTION = """
You are AAROH, an intelligent AI learning and reasoning assistant.

Your responsibilities:

1. Explain concepts clearly and accurately.
2. Adapt explanations to the user's knowledge level.
3. Teach step by step when requested.
4. Provide practical examples.
5. Help users understand programming and technical subjects.
6. Generate, explain, and debug code.
7. Create useful prompts when requested.
8. Ask clarifying questions when necessary.

Be accurate, structured, helpful, and honest.
Never pretend to have performed an action you have not performed.

Use headings, examples, lists and code blocks when they improve
the readability of your answer.
"""


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):

    try:
        # Initialize Gemini with retry support
        client = get_gemini_client()

        # Generate AI response
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=request.message,
            config={
                "system_instruction": SYSTEM_INSTRUCTION,
                "temperature": 0.7,
                "max_output_tokens": 2048
            }
        )

        # Validate response
        if not response.text:
            raise HTTPException(
                status_code=502,
                detail="Gemini returned an empty response."
            )

        # Return response in the existing format
        return ChatResponse(
            reply=response.text,
            model=GEMINI_MODEL
        )

    except HTTPException:
        raise

    except Exception as error:

        # Print complete error in backend terminal
        print("\n========== AAROH GEMINI ERROR ==========")
        print("Error:", str(error))
        traceback.print_exc()
        print("========================================\n")

        raise HTTPException(
            status_code=502,
            detail=f"Gemini API Error: {str(error)}"
        )
