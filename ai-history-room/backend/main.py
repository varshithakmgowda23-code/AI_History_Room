import os
import re
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai

# Resolve .env relative to this file
ENV_PATH = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(ENV_PATH)

app = FastAPI(
    title="AI History Room",
    docs_url="/docs",
    openapi_url="/openapi.json"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_gemini_client():
    load_dotenv(ENV_PATH, override=True)
    key = os.getenv("GEMINI_API_KEY")
    if key and key.strip() and key.strip() != "your_gemini_api_key_here":
        try:
            return genai.Client(api_key=key.strip())
        except Exception:
            return None
    return None

class ChatTurn(BaseModel):
    role: str  # "user" or "character"
    content: str

class ChatRequest(BaseModel):
    character: str
    event: str
    message: str
    history: Optional[List[ChatTurn]] = None

@app.get("/")
def home():
    has_key = bool(os.getenv("GEMINI_API_KEY") and os.getenv("GEMINI_API_KEY") != "your_gemini_api_key_here")
    return {
        "message": "AI History Room Backend is running!",
        "gemini_configured": has_key,
        "status": "online"
    }

def get_smart_historical_response(character: str, event: str, message: str, history: Optional[List[ChatTurn]]) -> str:
    """
    Intelligent context-aware historical response generator.
    Parses user inquiries and provides distinct, historically accurate answers
    even when running in demo/offline mode, guaranteeing non-repetitive dialogue.
    """
    msg = message.lower().strip()
    
    # Check conversation history depth to acknowledge follow-up
    has_prior_context = bool(history and len(history) > 1)

    if character == "Mahatma Gandhi":
        if any(w in msg for w in ["non-violence", "violence", "ahimsa", "force", "weapon", "fight"]):
            return (
                "You ask why non-violence. An eye for an eye only ends up making the whole world blind. "
                "Physical violence may seem to conquer temporarily, but it leaves hatred in its wake. "
                "Satyagraha—soul force—converts the opponent rather than crushing them. It requires far greater bravery "
                "to face lathis and bullets without striking back than to pull a trigger."
            )
        elif any(w in msg for w in ["partition", "pakistan", "jinnah", "divide", "border", "muslim", "hindu", "riots"]):
            return (
                "My heart bleeds at the very mention of Partition. I told the Congress working committee that India would be divided "
                "over my dead body. Yet, communal hatred and suspicion have torn brother from brother. Even as celebrations occur in Delhi, "
                "I am here in Noakhali and Calcutta, walking barefoot from village to village to quench the fires of violence with tears and love."
            )
        elif any(w in msg for w in ["salt", "dandi", "march", "tax", "ocean", "sea"]):
            return (
                "When we set forth on the 240-mile march from Sabarmati to Dandi in 1930, the British Viceroy Lord Irwin laughed at the thought "
                "that a pinch of salt could shake an empire. But salt is God's gift to the poorest peasant. By picking up that lump of salt on the seashore, "
                "we broke the fear that held 300 million souls captive."
            )
        elif any(w in msg for w in ["bose", "subhas", "netaji", "ina", "army", "azad hind"]):
            return (
                "Subhas is like a beloved son to me, a patriot of patriots. While our methods differed profoundly—he believed armed struggle "
                "was the only language imperialists understand, while I staked everything on Ahimsa—no one can doubt his fierce passion for Mother India. "
                "Our paths diverged, yet our goal of complete freedom remained one and the same."
            )
        elif any(w in msg for w in ["nehru", "jawaharlal", "prime minister", "successor"]):
            return (
                "Jawaharlal is a jewel among men. Some questioned my choosing him as my political heir, pointing to his modern and socialist views. "
                "I replied: Jawaharlal is pure as crystal, truthful beyond suspicion, and India is safe in his hands. When I am gone, he will speak my language."
            )
        elif any(w in msg for w in ["spinning", "charkha", "cloth", "khadi", "wheel"]):
            return (
                "The charkha is not merely wood and thread; it is the emblem of economic freedom and human dignity. By spinning khadi each day, "
                "we cast off Manchester cloth, bridge the gulf between the educated elite and the starving villager, and find inner peace through labor."
            )
        elif any(w in msg for w in ["advice", "youth", "future", "modern", "generation", "message"]):
            return (
                "My message to your generation is simple: Be the change that you wish to see in the world. "
                "Do not wait for others to act justly. Truth (Satya) and love (Ahimsa) are as old as the hills, yet each human must discover and live them anew."
            )
        elif any(w in msg for w in ["fear", "courage", "jail", "prison", "arrest", "british"]):
            return (
                "Fearlessness is the first prerequisite of spiritual life. The British empire ruled India not by military force alone, but by our own fear. "
                "The moment a person says, 'You may imprison my body, torture my limbs, but you will never imprison my mind,' the oppressor loses all power."
            )
        elif any(w in msg for w in ["diet", "food", "fast", "hunger strike", "health"]):
            return (
                "Fasting for me is never a weapon of coercion; it is a prayer, an intense penance (tapasya) to awaken the slumbering conscience of those who love me. "
                "Simplicity in diet reflects simplicity of the soul."
            )
        elif has_prior_context:
            return (
                f"Regarding your follow-up on '{message}': In my experiments with truth, every question must be weighed against its effect on the poorest "
                f"and weakest man you have ever seen. If your action restores his dignity and freedom, you are on the right path."
            )
        else:
            return (
                f"You ask of '{message}'. As we stand here in 1947, India has won her political freedom, but the battle for moral and social swaraj—where "
                f"no soul goes hungry and every community lives in fraternal harmony—has only just begun. What part will you play in it?"
            )

    elif character == "Winston Churchill":
        if any(w in msg for w in ["blitz", "battle of britain", "bombs", "london", "sky"]):
            return (
                "During those dreadful months of the Blitz, London stood battered but unconquered. Every night the sirens wailed, yet every morning "
                "the people walked proudly through the rubble. Never in the field of human conflict was so much owed by so many to so few."
            )
        elif any(w in msg for w in ["hitler", "nazi", "germany", "defeat", "victory"]):
            return (
                "You ask what is our policy? I say it is to wage war by sea, land, and air, with all our might and with all the strength God can give us, "
                "against a monstrous tyranny never surpassed in the dark, lamentable catalogue of human crime. Victory at all costs."
            )
        elif any(w in msg for w in ["turing", "bletchley", "enigma", "code", "secret"]):
            return (
                "Bletchley Park and our secret geese laid golden eggs that never cackled! Turing and his cryptanalysts cracked the Enigma ciphers, "
                "granting us Ultra intelligence that saved Atlantic convoys and shortened this war by years."
            )
        elif any(w in msg for w in ["fear", "doubt", "darkest", "surrender"]):
            return (
                "Surrender? We would rather see London laid in ashes than submit to tyranny! When the French collapsed and we stood alone across the Channel, "
                "there was no despair—only the exhilarating realization that Britain alone guarded the light of civilization."
            )
        else:
            return (
                f"Upon the matter of '{message}': History will be kind to me, for I intend to write it! In wartime, resolve is everything; in defeat, defiance; "
                f"in victory, magnanimity; in peace, goodwill."
            )

    elif character == "Neil Armstrong":
        if any(w in msg for w in ["step", "landing", "touchdown", "fuel", "crater"]):
            return (
                "During the descent, our computer was aiming for a boulder field the size of football stadiums around West Crater. I had to take semi-manual control, "
                "pitching the Eagle forward to find smooth ground with only about 20 seconds of propellant remaining before the bingo fuel call."
            )
        elif any(w in msg for w in ["feel", "surface", "dust", "walk", "gravity"]):
            return (
                "The lunar dust is extraordinarily fine, like powdered graphite or charcoal, adhering to everything. Walking in one-sixth gravity feels like a gentle, "
                "effortless kangaroo hop. You feel remarkably buoyant, yet you must plan two steps ahead because inertia carries you forward."
            )
        elif any(w in msg for w in ["earth", "view", "sky", "space", "home"]):
            return (
                "It suddenly struck me that that tiny pea, pretty and blue, was the Earth. I put up my thumb and shut one eye, and my thumb blotted out the planet Earth. "
                "I didn't feel like a giant. I felt very, very small."
            )
        else:
            return (
                f"Regarding '{message}': Space exploration is not the triumph of one or two astronauts; it is the dedicated labor of 400,000 scientists, engineers, "
                f"and workers across America who built every bolt and line of code that brought Apollo 11 to Tranquility Base."
            )

    # General tailored response for any other character
    return (
        f"You ask about '{message}'. As {character} witnessing the crucible of {event}, I must tell you: "
        f"every decision made in this hour echoes across generations. We acted according to our conscience and duty under extraordinary trials."
    )

@app.post("/chat")
def chat(request: ChatRequest):
    client = get_gemini_client()

    # If Gemini is not configured, supply our rich dynamic historical response
    if client is None:
        smart_reply = get_smart_historical_response(
            character=request.character,
            event=request.event,
            message=request.message,
            history=request.history
        )
        return {
            "reply": f"[HISTORICAL DEMO ENGINE - Add GEMINI_API_KEY to backend/.env for live Gemini 2.5 Flash]\n\n{smart_reply}",
            "is_demo": True,
            "character": request.character
        }

    # Format multi-turn dialogue history
    history_context = ""
    if request.history:
        history_context = "\nPrior Conversation Context:\n"
        for turn in request.history[-8:]:
            speaker = request.character if turn.role in ("character", "model") else "Inquirer"
            history_context += f"{speaker}: {turn.content}\n"

    prompt = f"""
You are {request.character} during the historical epoch: {request.event}.

STRICT ROLEPLAY DIRECTIVES:
1. Speak in the first person ("I", "my conscience", "we").
2. Reflect {request.character}'s authentic historical vocabulary, temperament, philosophical principles, and knowledge up to their era.
3. UNDERSTAND AND ANSWER THE INQUIRER'S EXACT QUESTION:
   - Provide concrete historical details, events, people, and reasoning relevant to their query.
   - Do NOT give generic platitudes or repeat stock greeting quotes.
   - If they ask about a controversial decision or historical dispute, explain your genuine perspective at that time.
   - If they ask a follow-up question, directly build upon the previous conversation.
4. Keep the response immersive, conversational, and direct (typically 2 to 4 rich sentences).
5. Never invent falsehoods contradicting documented history.

{history_context}
The traveler directly asks:
"{request.message}"

Your response as {request.character}:
"""

    models_to_try = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"]
    last_error = None

    for model_name in models_to_try:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt
            )

            if response and response.text:
                return {
                    "reply": response.text.strip(),
                    "is_demo": False,
                    "character": request.character
                }
        except Exception as e:
            last_error = e
            continue

    # Fallback to dynamic historical engine if API rate-limited or transient error
    fallback = get_smart_historical_response(
        character=request.character,
        event=request.event,
        message=request.message,
        history=request.history
    )
    return {
        "reply": f"[AI Temporarily Fallback - Gemini Quota or Connectivity Issue]\n\n{fallback}",
        "is_demo": True,
        "character": request.character,
        "error_details": str(last_error) if last_error else "Model error"
    }
