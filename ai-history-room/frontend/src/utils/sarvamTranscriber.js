// Streams microphone audio to the backend (/ws/transcribe), which relays it to Sarvam Saaras v4.
// The browser never sees the Sarvam key. Audio is sent as 16 kHz, 16-bit mono PCM in ~100 ms chunks.

const BACKEND_WS = "ws://127.0.0.1:8000/ws/transcribe";
const TARGET_RATE = 16000;
const CHUNK_SAMPLES = 1600; // 100 ms at 16 kHz

// Downsamples the microphone to 16 kHz and converts to 16-bit PCM inside the audio thread.
const WORKLET_SOURCE = `
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / ${TARGET_RATE};
    this.position = 0;
    this.buffer = new Int16Array(${CHUNK_SAMPLES});
    this.filled = 0;
  }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    // Average the source samples that fall into each 16 kHz output sample.
    while (this.position < channel.length) {
      const start = Math.floor(this.position);
      const end = Math.min(channel.length, Math.floor(this.position + this.ratio));
      let sum = 0;
      for (let i = start; i < Math.max(end, start + 1); i++) sum += channel[i];
      const sample = Math.max(-1, Math.min(1, sum / Math.max(1, end - start)));
      this.buffer[this.filled++] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      if (this.filled === this.buffer.length) {
        this.port.postMessage(this.buffer.buffer.slice(0));
        this.filled = 0;
      }
      this.position += this.ratio;
    }
    this.position -= channel.length;
    return true;
  }
}
registerProcessor("pcm-capture", PcmCaptureProcessor);
`;

export class TranscriptionError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function microphoneError(error) {
  if (error?.name === "NotAllowedError" || error?.name === "SecurityError") {
    return new TranscriptionError("mic_denied", "Microphone permission was denied. Allow microphone access in the browser and try again.");
  }
  if (error?.name === "NotFoundError" || error?.name === "OverconstrainedError") {
    return new TranscriptionError("mic_missing", "No microphone was found. Connect a microphone and try again.");
  }
  if (error?.name === "NotReadableError") {
    return new TranscriptionError("mic_busy", "The microphone is in use by another application.");
  }
  return new TranscriptionError("mic_error", "The microphone could not be started.");
}

/**
 * Starts a live transcription session.
 * onEvent receives backend events: {type: "partial" | "final", utterance, text, language},
 * {type: "speech_start" | "speech_end"}, {type: "error", code, message, fatal}.
 * onStatus receives "connecting" | "listening" | "finishing" | "idle".
 * Returns {stop, cancel}: stop waits for the last final transcript, cancel discards it.
 */
export async function startTranscription({ onEvent, onStatus, language = "auto" }) {
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) {
    throw new TranscriptionError("mic_unsupported", "This browser cannot capture microphone audio. Please use a recent Chrome, Edge, Firefox or Safari.");
  }

  onStatus("connecting");
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  } catch (error) {
    onStatus("idle");
    throw microphoneError(error);
  }

  const context = new AudioContext();
  const workletUrl = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: "application/javascript" }));
  let socket;
  let finished = false;

  const cleanup = () => {
    if (finished) return;
    finished = true;
    stream.getTracks().forEach((track) => track.stop());
    context.close().catch(() => {});
    URL.revokeObjectURL(workletUrl);
    onStatus("idle");
  };

  try {
    await context.audioWorklet.addModule(workletUrl);
    socket = new WebSocket(`${BACKEND_WS}?language=${encodeURIComponent(language)}`);
    socket.binaryType = "arraybuffer";
    await new Promise((resolve, reject) => {
      socket.onopen = resolve;
      socket.onerror = () => reject(new TranscriptionError("ws_failed", "Could not connect to the voice service. Make sure the backend is running on port 8000."));
    });
  } catch (error) {
    cleanup();
    throw error instanceof TranscriptionError ? error : new TranscriptionError("audio_error", "Audio capture could not start.");
  }

  const source = context.createMediaStreamSource(stream);
  const capture = new AudioWorkletNode(context, "pcm-capture");
  capture.port.onmessage = ({ data }) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(data);
  };
  source.connect(capture);

  socket.onmessage = ({ data }) => {
    let message;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    if (message.type === "ready") onStatus("listening");
    else if (message.type === "closed") cleanup();
    else onEvent(message);
    if (message.type === "error" && message.fatal) cleanup();
  };
  socket.onclose = cleanup;
  socket.onerror = () => {
    if (!finished) onEvent({ type: "error", fatal: true, code: "ws_failed", message: "The connection to the voice service was lost." });
    cleanup();
  };

  const stopCapture = () => {
    source.disconnect();
    capture.disconnect();
    stream.getTracks().forEach((track) => track.stop());
  };

  return {
    // Ends recording; the backend sends the final transcript, then closes.
    stop() {
      if (finished) return;
      stopCapture();
      onStatus("finishing");
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "stop" }));
      setTimeout(() => {
        if (!finished) socket.close();
      }, 8000);
    },
    // Ends recording immediately and ignores any transcript still on its way.
    cancel() {
      if (finished) return;
      socket.onmessage = null;
      stopCapture();
      socket.close();
      cleanup();
    },
  };
}
