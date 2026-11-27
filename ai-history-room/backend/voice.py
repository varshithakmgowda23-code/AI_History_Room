"""Sarvam AI voice features: realtime speech-to-text (Saaras v4) and text-to-speech (Bulbul v4 Flash).

The Sarvam key stays on the server. The browser streams microphone audio to /ws/transcribe and
asks /tts for speech; neither ever sees the key. The key is never logged.
"""

import asyncio
import base64
import logging
import os
import re
from typing import List, Optional

from dotenv import dotenv_values
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from sarvamai import AsyncSarvamAI, RealtimeAudioInput, RealtimeEnd, SarvamAI
from sarvamai.core.api_error import ApiError

logger = logging.getLogger("ai_history_room.voice")
router = APIRouter()

ENV_PATH = os.path.join(os.path.dirname(__file__), ".env")
STT_MODEL = "saaras:v4"
TTS_MODEL = "bulbul:v4-flash"
STT_SAMPLE_RATE = 16000  # Browser sends 16 kHz, 16-bit, mono PCM (linear16).
TTS_MAX_CHARS = 2500  # Bulbul REST limit per request.
STT_LANGUAGES = {
    "auto", "en-IN", "hi-IN", "bn-IN", "kn-IN", "ml-IN", "mr-IN", "or-IN", "pa-IN", "ta-IN", "te-IN",
    "gu-IN", "as-IN", "ur-IN", "ne-IN", "kok-IN", "ks-IN", "sd-IN", "sa-IN", "sat-IN", "mni-IN",
    "brx-IN", "mai-IN", "doi-IN",
}

# Bulbul v4 Flash personas (from Sarvam's v4 voice catalogue). v3 speaker names do not work with v4.
# English voice per character, chosen for a calm narrative delivery that suits historical figures.
CHARACTER_VOICES = {
    "Mahatma Gandhi": "shubh_en_narration_gentle",
    "Jawaharlal Nehru": "sarang_en_narration",
    "Subhas Chandra Bose": "girish_en_documentary",
    "Winston Churchill": "rustom_en_suspense",
    "Franklin D. Roosevelt": "shubh_en_audiobook",
    "Alan Turing": "kalpit_en_edtech",
    "Maximilien Robespierre": "deven_en_conversation",
    "Marie Antoinette": "simran_en_narration",
    "Marquis de Lafayette": "dev_en_conversational",
    "Captain Edward John Smith": "shubh_en_narration",
    "Thomas Andrews": "rohan_en_recovery",
    "Margaret 'Molly' Brown": "roopa_en_conversational",
    "Neil Armstrong": "sarang_en_narration",
    "Buzz Aldrin": "nachiket_en_ads",
    "Margaret Hamilton": "aparna_en_edtech",
}
FEMALE_CHARACTERS = {"Marie Antoinette", "Margaret 'Molly' Brown", "Margaret Hamilton"}

# (male, female) voice for replies written in another language. Tamil has no female v4 persona.
LANGUAGE_VOICES = {
    "en-IN": ("shubh_en_narration", "simran_en_narration"),
    "hi-IN": ("anand_hi_documentary", "simran_hi_narration"),
    "mr-IN": ("soham_mr_narration", "neha_mr_narration"),
    "bn-IN": ("arnab_bn_conversation", "roopa_bn_conversational"),
    "gu-IN": ("bhavik_gu_conversation", "pooja_gu_conversational"),
    "kn-IN": ("chetan_kn_conversation", "suchitra_kn_narration"),
    "pa-IN": ("anand_pa_conversation", "harpreet_pa_narration"),
    "ta-IN": ("vijay_ta_narration", "vijay_ta_narration"),
    "te-IN": ("tarun_te_narration", "kavitha_te_narration"),
}

# Unicode script ranges used to pick the TTS language from the reply text.
SCRIPT_LANGUAGES = [
    (re.compile(r"[ঀ-৿]"), "bn-IN"),
    (re.compile(r"[਀-੿]"), "pa-IN"),
    (re.compile(r"[઀-૿]"), "gu-IN"),
    (re.compile(r"[஀-௿]"), "ta-IN"),
    (re.compile(r"[ఀ-౿]"), "te-IN"),
    (re.compile(r"[ಀ-೿]"), "kn-IN"),
    (re.compile(r"[ഀ-ൿ]"), "ml-IN"),
    (re.compile(r"[଀-୿]"), "od-IN"),
    (re.compile(r"[ऀ-ॿ]"), "hi-IN"),  # Devanagari: Hindi unless the user spoke Marathi.
]


def _setting(name: str) -> str:
    """Reads backend/.env on each call so key changes apply without a restart. Independent of Gemini settings."""
    file_value = (dotenv_values(ENV_PATH).get(name) or "").strip() if os.path.exists(ENV_PATH) else ""
    return file_value or (os.getenv(name) or "").strip()


def sarvam_key() -> str:
    key = _setting("SARVAM_API_KEY")
    return "" if key in {"", "your_api_key_here"} else key


def sarvam_key_configured() -> bool:
    return bool(sarvam_key())


def _sarvam_error_code(body) -> str:
    """Sarvam's machine-readable error code, e.g. "invalid_api_key_error", if the body has one."""
    if isinstance(body, dict):
        error = body.get("error")
        if isinstance(error, dict):
            return str(error.get("code") or "")
    return str(body or "")[:200]


def _describe_sarvam_status(status_code: Optional[int], body=None) -> tuple:
    """Classifies Sarvam failures by status and error code. Sarvam uses 403 for an invalid key."""
    detail = _sarvam_error_code(body).lower()
    if status_code == 401 or "api_key" in detail or "subscription_key" in detail or "auth" in detail:
        return "sarvam_auth", "Sarvam rejected the API key. Check SARVAM_API_KEY in backend/.env."
    if status_code in (402, 429) or any(word in detail for word in ("quota", "credit", "insufficient", "limit")):
        return "sarvam_quota", "Sarvam credits are exhausted or the rate limit was reached. Check your Sarvam dashboard."
    if status_code == 403:
        return "sarvam_forbidden", "Sarvam refused the request (403). Check the API key and your plan in the Sarvam dashboard."
    return "sarvam_error", f"Sarvam returned an error ({status_code}). Please try again."


# ---------------------------------------------------------------------------
# Speech-to-text: browser <-> FastAPI WebSocket <-> Sarvam Saaras v4 realtime
# ---------------------------------------------------------------------------
#
# Browser to backend: binary frames of 16 kHz mono 16-bit PCM (about 100 ms each),
#                     then the text frame {"type": "stop"} to finish.
# Backend to browser: JSON {"type": "ready" | "speech_start" | "speech_end" | "partial" |
#                     "final" | "error" | "closed", ...}. Partial and final events carry
#                     "utterance" (index), "text" and, with language=auto, "language".


async def _send_json(ws: WebSocket, payload: dict) -> None:
    try:
        await ws.send_json(payload)
    except Exception:
        pass  # Browser already gone.


@router.websocket("/ws/transcribe")
async def transcribe(ws: WebSocket, language: str = "auto"):
    await ws.accept()
    key = sarvam_key()
    if not key:
        await _send_json(ws, {"type": "error", "fatal": True, "code": "sarvam_not_configured",
                              "message": "Voice input is not configured. Add SARVAM_API_KEY to backend/.env."})
        await _send_json(ws, {"type": "closed"})
        await ws.close()
        return
    language_code = language if language in STT_LANGUAGES else "auto"
    session = {"fatal_error_sent": False, "language": language_code}

    client = AsyncSarvamAI(api_subscription_key=key)
    try:
        async with client.speech_to_text_realtime_streaming.connect(
            language_code=language_code,
            model=STT_MODEL,
            stream_type="fast",  # Low-latency partials for live typing.
            encoding="linear16",
            sample_rate=str(STT_SAMPLE_RATE),
        ) as sarvam:
            await _relay(ws, sarvam, session)
    except ApiError as error:
        code, message = _describe_sarvam_status(error.status_code, error.body)
        logger.warning("Sarvam STT connection rejected: status=%s", error.status_code)
        await _send_json(ws, {"type": "error", "fatal": True, "code": code, "message": message})
    except Exception as error:
        logger.warning("Sarvam STT session failed: %s", type(error).__name__)
        if not session["fatal_error_sent"]:  # Sarvam closing after its own error is not a second failure.
            await _send_json(ws, {"type": "error", "fatal": True, "code": "sarvam_unreachable",
                                  "message": "The connection to Sarvam speech-to-text failed. Check the internet connection."})
    finally:
        await _send_json(ws, {"type": "closed"})
        try:
            await ws.close()
        except Exception:
            pass


async def _relay(ws: WebSocket, sarvam, session: dict) -> None:
    """Runs both directions until the browser stops and Sarvam finishes the last utterance."""
    upstream_done = asyncio.Event()

    async def browser_to_sarvam():
        try:
            while True:
                message = await ws.receive()
                if message.get("type") == "websocket.disconnect":
                    break
                if message.get("bytes"):
                    await sarvam.send_realtime_audio_input(
                        RealtimeAudioInput(audio=base64.b64encode(message["bytes"]).decode("ascii")))
                elif message.get("text") and '"stop"' in message["text"]:
                    break
        except WebSocketDisconnect:
            pass
        finally:
            upstream_done.set()
            try:
                await sarvam.send_realtime_end(RealtimeEnd())  # Sarvam finalizes the pending utterance, then closes.
            except Exception:
                pass

    async def sarvam_to_browser():
        async for event in sarvam:
            kind = getattr(event, "event", None)
            if kind == "session.begin":
                # Sarvam accepted the session: the browser may show "listening".
                await _send_json(ws, {"type": "ready", "model": STT_MODEL, "language": session["language"]})
            elif kind == "transcript.partial":
                await _send_json(ws, {"type": "partial", "utterance": event.utterance_idx,
                                      "text": event.text, "language": event.language})
            elif kind == "transcript.final":
                await _send_json(ws, {"type": "final", "utterance": event.utterance_idx,
                                      "text": event.text, "language": event.language})
            elif kind == "vad.speech_start":
                await _send_json(ws, {"type": "speech_start"})
            elif kind == "vad.speech_end":
                await _send_json(ws, {"type": "speech_end"})
            elif kind == "error":
                code, message = _describe_sarvam_status(event.status_code, {"error": {"code": event.code}})
                if code in ("sarvam_error", "sarvam_forbidden"):
                    code, message = f"sarvam_{event.code}", event.message
                logger.warning("Sarvam STT error: code=%s fatal=%s", event.code, event.is_fatal)
                if event.is_fatal:
                    session["fatal_error_sent"] = True
                await _send_json(ws, {"type": "error", "fatal": event.is_fatal, "code": code, "message": message})
            elif kind == "session.end":
                break

    upstream = asyncio.create_task(browser_to_sarvam())
    downstream = asyncio.create_task(sarvam_to_browser())
    done, _ = await asyncio.wait({upstream, downstream}, return_when=asyncio.FIRST_COMPLETED)
    if downstream in done:
        upstream.cancel()  # Sarvam closed first (error or timeout).
    else:
        try:
            await asyncio.wait_for(downstream, timeout=10)  # Wait for the final transcript after "end".
        except asyncio.TimeoutError:
            downstream.cancel()
    for task in (upstream, downstream):
        if task.done() and not task.cancelled() and task.exception():
            raise task.exception()


# ---------------------------------------------------------------------------
# Text-to-speech: Gemini reply -> Sarvam Bulbul v4 Flash -> WAV audio (base64)
# ---------------------------------------------------------------------------

class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=8000)
    character: str = Field(min_length=1, max_length=200)
    # Language the user last spoke, from speech-to-text. Used only to tell Marathi from Hindi.
    language_hint: Optional[str] = None


def _speech_language(text: str, hint: Optional[str]) -> str:
    for pattern, language in SCRIPT_LANGUAGES:
        if pattern.search(text):
            if language == "hi-IN" and hint == "mr-IN":
                return "mr-IN"
            return language
    return "en-IN"


def _speech_text(text: str) -> str:
    """Removes markup that should not be read aloud and keeps within Bulbul's length limit."""
    cleaned = re.sub(r"\[[^\]]*\]", " ", text)  # Bracketed notes.
    cleaned = re.sub(r"[*_#`>]+", "", cleaned)  # Markdown symbols.
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if len(cleaned) <= TTS_MAX_CHARS:
        return cleaned
    cut = cleaned[:TTS_MAX_CHARS]
    end = max(cut.rfind(". "), cut.rfind("? "), cut.rfind("! "), cut.rfind("। "))
    return cut[: end + 1] if end > TTS_MAX_CHARS // 2 else cut


def _speaker(character: str, language: str) -> str:
    if language == "en-IN" and character in CHARACTER_VOICES:
        return CHARACTER_VOICES[character]
    male, female = LANGUAGE_VOICES.get(language, LANGUAGE_VOICES["en-IN"])
    return female if character in FEMALE_CHARACTERS else male


@router.post("/tts")
def text_to_speech(request: SpeechRequest):
    key = sarvam_key()
    if not key:
        raise HTTPException(503, {"code": "sarvam_not_configured",
                                  "message": "Voice output is not configured. Add SARVAM_API_KEY to backend/.env."})
    text = _speech_text(request.text)
    if not text:
        raise HTTPException(400, {"code": "tts_empty", "message": "There is no text to speak."})
    language = _speech_language(text, request.language_hint)
    if language not in LANGUAGE_VOICES:
        raise HTTPException(422, {"code": "tts_language_unsupported",
                                  "message": "Bulbul v4 Flash has no voice for this language yet. The text reply is shown instead."})
    speaker = _speaker(request.character, language)

    try:
        result = SarvamAI(api_subscription_key=key).text_to_speech.convert(
            text=text,
            language_code=language,
            model=TTS_MODEL,
            speaker=speaker,
            pace=0.95,
        )
    except ApiError as error:
        code, message = _describe_sarvam_status(error.status_code, error.body)
        if error.status_code == 400:
            code, message = "tts_bad_request", "Sarvam could not synthesise this reply."
        logger.warning("Sarvam TTS failed: status=%s speaker=%s", error.status_code, speaker)
        raise HTTPException(503 if code == "sarvam_quota" else 502, {"code": code, "message": message})
    except Exception as error:
        logger.warning("Sarvam TTS failed: %s", type(error).__name__)
        raise HTTPException(502, {"code": "sarvam_unreachable",
                                  "message": "Could not reach Sarvam text-to-speech. The text reply is still shown."})

    audios: List[str] = list(result.audios or [])
    if not audios:
        raise HTTPException(502, {"code": "tts_empty_audio", "message": "Sarvam returned no audio for this reply."})
    return {"audios": audios, "mime": "audio/wav", "model": TTS_MODEL, "speaker": speaker, "language": language}
