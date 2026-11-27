// Plays a character's reply using Sarvam Bulbul v4 Flash through the backend (/tts).
// The Sarvam key stays on the server. Recent audio is cached so replaying a reply costs no credits.
import axios from "axios";

const BACKEND_TTS = "http://127.0.0.1:8000/tts";
const CACHE_LIMIT = 20;
const cache = new Map();

export class SpeechError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function fetchSpeech(text, character, languageHint) {
  // Cache the request itself, so duplicate calls share one Sarvam request (and its credits).
  const key = `${character}\u0000${text}`;
  if (cache.has(key)) return cache.get(key);
  const request = axios
    .post(BACKEND_TTS, { text, character, language_hint: languageHint }, { timeout: 45000 })
    .then(({ data }) => data)
    .catch((error) => {
      cache.delete(key); // Do not cache failures.
      const detail = error.response?.data?.detail;
      if (detail?.message) throw new SpeechError(detail.code, detail.message);
      throw new SpeechError("tts_unreachable", "Voice playback is unavailable because the backend could not be reached.");
    });
  cache.set(key, request);
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value);
  return request;
}

/**
 * Speaks text aloud. Returns a controller with stop().
 * Callbacks: onStart() when audio begins, onEnd() when it finishes or stops, onError(SpeechError).
 */
export function speakWithSarvam(text, { character, languageHint, onStart, onEnd, onError }) {
  let stopped = false;
  let audio = null;

  const finish = () => {
    if (audio) {
      audio.pause();
      audio.src = "";
    }
    onEnd?.();
  };

  (async () => {
    let data;
    try {
      data = await fetchSpeech(text, character, languageHint);
    } catch (error) {
      if (!stopped) {
        onError?.(error);
        onEnd?.();
      }
      return;
    }
    // Bulbul may return the reply in several clips; play them in order.
    for (let i = 0; i < data.audios.length && !stopped; i++) {
      audio = new Audio(`data:${data.mime};base64,${data.audios[i]}`);
      try {
        await new Promise((resolve, reject) => {
          audio.onended = resolve;
          audio.onerror = () => reject(new SpeechError("playback_failed", "The browser could not play the character's voice."));
          audio.play().then(() => i === 0 && onStart?.(), (error) =>
            reject(new SpeechError("playback_blocked", error?.name === "NotAllowedError"
              ? "The browser blocked audio playback. Click ▶ SPEAK to hear the reply."
              : "The browser could not play the character's voice.")));
        });
      } catch (error) {
        if (!stopped) onError?.(error);
        break;
      }
    }
    if (!stopped) finish();
  })();

  return {
    stop() {
      if (stopped) return;
      stopped = true;
      finish();
    },
  };
}
