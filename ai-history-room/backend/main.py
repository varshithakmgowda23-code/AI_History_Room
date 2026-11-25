
import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai

# Resolve .env relative to this file so startup works from the project root too.
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

app = FastAPI(
    title="AI History Room",
    docs_url="/docs",
    openapi_url="/openapi.json"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_key = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=api_key) if api_key else None

class ChatRequest(BaseModel):
    character: str
    event: str
    message: str

@app.get("/")
def home():
    return {"message": "AI History Room Backend is running!"}

@app.post("/chat")
def chat(request: ChatRequest):

    if client is None:
        raise HTTPException(
            status_code=503,
            detail="Gemini API is not configured. Set GEMINI_API_KEY in backend/.env."
        )

    prompt = f"""
    You are roleplaying as {request.character}.

    Historical event: {request.event}

    Instructions:
    - Maintain the historical personality and viewpoints.
    - Answer using historically documented information.
    - Explain things in simple, engaging language.
    - Never invent historical facts.
    - Clearly distinguish historical facts from imagined dialogue.
    - Stay in character.

    User asks: {request.message}
    """

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )

        if not response.text:
            raise HTTPException(
                status_code=502,
                detail="Gemini returned an empty response. Please try again."
            )

        return {"reply": response.text}

    except HTTPException:
        raise

    except Exception:
        # Do not return provider errors: they can disclose configuration details.
        raise HTTPException(
            status_code=502,
            detail="Gemini request failed. Check the backend configuration and try again."
        )
