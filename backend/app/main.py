
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.chat import router as chat_router
from app.api.prompts import router as prompts_router


# --------------------------------------------------
# AAROH APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="AAROH AI",
    description=(
        "Adaptive AI for Learning, Reasoning and "
        "Intelligent Task Orchestration"
    ),
    version="1.0.0"
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# API ROUTERS
# --------------------------------------------------

app.include_router(chat_router)
app.include_router(prompts_router)


# --------------------------------------------------
# HOME ENDPOINT
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to AAROH AI",
        "project": "Adaptive AI for Learning, Reasoning and Intelligent Task Orchestration",
        "version": "1.0.0",
        "status": "Running"
    }


# --------------------------------------------------
# SYSTEM STATUS
# --------------------------------------------------

@app.get("/api/status")
def system_status():
    return {
        "application": "AAROH AI",
        "status": "Connected",
        "version": "1.0.0",
        "modules": {
            "ai_chat": "Available",
            "prompt_architect": "Available",
            "prompt_evaluator": "Available"
        }
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "message": "AAROH backend is operational"
    }
