import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { CharacterAvatar } from './CharacterAvatars';
import { playClickSound, playDialogueBeep, playChimeSound } from '../utils/soundEffects';
import { startTranscription } from '../utils/sarvamTranscriber';
import { applyTranscriptEvent, createTranscriptState } from '../utils/liveTranscript';
import { speakWithSarvam } from '../utils/sarvamSpeech';

const MIC_STATUS_TEXT = {
  connecting: "Connecting to Sarvam…",
  listening: "Listening — speak now. Your words appear in the box as you talk.",
  finishing: "Finishing transcription…",
};

export function InteractionRoom({ event, character, onBackToCharacters, onBackToEvents }) {
  const [messages, setMessages] = useState(() => [
    {
      role: "character",
      content: character.greeting,
      timestamp: "00:00",
      isDemo: false
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  // Microphone: "idle" | "connecting" | "listening" | "finishing"
  const [micStatus, setMicStatus] = useState("idle");
  const [voiceActivity, setVoiceActivity] = useState(false);
  const [displayedText, setDisplayedText] = useState(character.greeting);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [apiNotice, setApiNotice] = useState(null);

  const typewriterRef = useRef(null);
  const transcriberRef = useRef(null);
  const transcriptStateRef = useRef(createTranscriptState());
  const inputValueRef = useRef("");
  const speechRef = useRef(null);
  const spokenLanguageRef = useRef(null);
  const isListening = micStatus !== "idle";

  // Single place that changes the message box, so live transcripts always see the latest text.
  const updateInput = useCallback((value) => {
    inputValueRef.current = value;
    setInputText(value);
  }, []);

  // Speak a character reply with Sarvam Bulbul v4 Flash. Never runs when Voice is off.
  const speakText = useCallback((text) => {
    if (!speechEnabled || !text) return;
    speechRef.current?.stop();
    speechRef.current = speakWithSarvam(text, {
      character: character.name,
      languageHint: spokenLanguageRef.current,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: (error) => setApiNotice(`Voice unavailable: ${error.message}`),
    });
  }, [speechEnabled, character]);

  // Stop character speech
  const stopSpeech = useCallback(() => {
    speechRef.current?.stop();
    speechRef.current = null;
    setIsSpeaking(false);
  }, []);

  // Stop audio and microphone when leaving the chamber.
  useEffect(() => {
    return () => {
      speechRef.current?.stop();
      transcriberRef.current?.cancel();
    };
  }, []);

  // Typewriter effect for latest character message
  useEffect(() => {
    const latestMsg = messages[messages.length - 1];
    if (latestMsg && latestMsg.role === "character") {
      // Play audio speech asynchronously
      const speechTimer = setTimeout(() => {
        speakText(latestMsg.content);
      }, 50);

      let currentIdx = 0;
      const fullText = latestMsg.content;

      if (typewriterRef.current) clearInterval(typewriterRef.current);

      typewriterRef.current = setInterval(() => {
        if (currentIdx < fullText.length) {
          setDisplayedText(fullText.slice(0, currentIdx + 1));
          if (currentIdx % 3 === 0) playDialogueBeep();
          currentIdx++;
        } else {
          clearInterval(typewriterRef.current);
        }
      }, 20);

      return () => {
        clearTimeout(speechTimer);
        if (typewriterRef.current) clearInterval(typewriterRef.current);
      };
    }
  }, [messages, speakText]);

  // Fast-forward / complete typewriter on click
  const handleSkipTypewriter = () => {
    const latestMsg = messages[messages.length - 1];
    if (latestMsg && latestMsg.role === "character" && displayedText.length < latestMsg.content.length) {
      if (typewriterRef.current) clearInterval(typewriterRef.current);
      setDisplayedText(latestMsg.content);
    }
  };

  // Live transcription event from Sarvam: write it into the editable message box.
  const handleTranscriptEvent = useCallback((event) => {
    if (event.type === "partial" || event.type === "final") {
      if (event.language) spokenLanguageRef.current = event.language;
      const result = applyTranscriptEvent(inputValueRef.current, transcriptStateRef.current, event);
      transcriptStateRef.current = result.state;
      if (result.text !== inputValueRef.current) updateInput(result.text);
      if (event.type === "final") setVoiceActivity(false);
    } else if (event.type === "speech_start") {
      setVoiceActivity(true);
    } else if (event.type === "speech_end") {
      setVoiceActivity(false);
    } else if (event.type === "error") {
      setApiNotice(`Voice input: ${event.message}`);
    }
  }, [updateInput]);

  // Toggle microphone recording (Sarvam Saaras v4 realtime). Never sends automatically.
  const handleToggleVoiceInput = async () => {
    playClickSound();
    if (isListening) {
      transcriberRef.current?.stop();
      return;
    }
    stopSpeech();
    setApiNotice(null);
    transcriptStateRef.current = createTranscriptState();
    try {
      transcriberRef.current = await startTranscription({
        onEvent: handleTranscriptEvent,
        onStatus: (status) => {
          setMicStatus(status);
          if (status === "idle") {
            setVoiceActivity(false);
            transcriberRef.current = null;
          }
        },
      });
    } catch (error) {
      setMicStatus("idle");
      setApiNotice(`Voice input: ${error.message}`);
    }
  };

  const handleClearInput = () => {
    playClickSound();
    transcriptStateRef.current = { ...transcriptStateRef.current, tail: "", userEdited: true };
    updateInput("");
  };

  // Send message to backend
  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    playClickSound();
    stopSpeech();
    // Sending ends any recording, so late transcripts cannot refill the box.
    transcriberRef.current?.cancel();
    transcriberRef.current = null;
    transcriptStateRef.current = createTranscriptState();
    updateInput("");

    const userMessage = {
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      // Build conversation history for the backend
      const historyPayload = newMessages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      // Connect to existing FastAPI backend
      const response = await axios.post("http://127.0.0.1:8000/chat", {
        character: character.name,
        event: `${event.name} (${event.year})`,
        message: text,
        history: historyPayload
      }, {
        headers: { "Content-Type": "application/json" },
        timeout: 25000
      });

      const replyData = response.data;
      const characterReply = {
        role: "character",
        content: replyData.reply || "My thoughts are clouded in the mist of history.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isDemo: Boolean(replyData.is_demo)
      };

      if (replyData.is_demo) {
        setApiNotice("Demo mode is on (DEMO_MODE=true in backend/.env). These replies are scripted, not generated by Gemini.");
      } else {
        setApiNotice(null);
      }

      setMessages(prev => [...prev, characterReply]);
      playChimeSound();
    } catch (error) {
      console.error("Chat request failed:", error);
      // No invented reply: report the problem and let the user retry.
      const detail = error.response?.data?.detail;
      if (detail?.message) {
        setApiNotice(detail.message);
      } else if (error.response) {
        setApiNotice(`The backend returned an error (${error.response.status}). Please try again.`);
      } else {
        setApiNotice("Backend connection failed. Please ensure your FastAPI backend is running on http://127.0.0.1:8000.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const latestMessage = messages[messages.length - 1];

  return (
    <div className="interaction-room-container" style={{ "--event-theme": event.themeColor }}>
      {/* Top HUD Navigation */}
      <div className="room-hud">
        <div className="hud-left">
          <button
            className="hud-btn back-characters-btn"
            onClick={() => {
              playClickSound();
              stopSpeech();
              onBackToCharacters();
            }}
          >
            ← WITNESS SELECT
          </button>
          <button
            className="hud-btn back-events-btn"
            onClick={() => {
              playClickSound();
              stopSpeech();
              onBackToEvents();
            }}
          >
            TIME ARCHIVE
          </button>
        </div>

        <div className="hud-center">
          <span className="room-coordinate-badge">
            <span className="blink-dot"></span>
            CHAMBER // {event.year} // {character.title.toUpperCase()}
          </span>
        </div>

        <div className="hud-right">
          <button
            className={`hud-btn sound-toggle-btn ${speechEnabled ? "active" : ""}`}
            onClick={() => {
              playClickSound();
              if (speechEnabled) stopSpeech();
              setSpeechEnabled(!speechEnabled);
            }}
            title={speechEnabled ? "Voice Audio: Enabled" : "Voice Audio: Muted"}
          >
            {speechEnabled ? "🔊 VOICE ON" : "🔇 VOICE OFF"}
          </button>

          <button
            className="hud-btn history-toggle-btn"
            onClick={() => {
              playClickSound();
              setShowHistoryModal(!showHistoryModal);
            }}
          >
            📜 LOG ({messages.length})
          </button>
        </div>
      </div>

      {/* Main Historical Stage */}
      <div className="character-stage">
        {/* Character portrait: the same avatar shown on the witness select screen */}
        <div className="three-d-stage-container chamber-avatar-stage">
          <CharacterAvatar
            avatarId={character.avatarId}
            isSpeaking={isSpeaking}
            size="large"
            className="chamber-avatar"
          />
        </div>

        {/* Floating Historical Nameplate */}
        <div className="character-nameplate floating-3d-nameplate">
          <div className="nameplate-title">{character.title}</div>
          <h2 className="nameplate-name">{character.name}</h2>
          <div className="nameplate-era">{event.name} • {event.year}</div>
        </div>

        {/* Audio Waveform Equalizer when speaking */}
        {isSpeaking && (
          <div className="speech-waveform" title="Character speaking">
            <span className="bar bar-1"></span>
            <span className="bar bar-2"></span>
            <span className="bar bar-3"></span>
            <span className="bar bar-4"></span>
            <span className="bar bar-5"></span>
            <span className="waveform-label">VOICE ACTIVE</span>
          </div>
        )}
      </div>

      {/* API Notice / Demo Banner if applicable */}
      {apiNotice && (
        <div className="api-notice-bar">
          <span className="notice-icon">⚠️</span>
          <span className="notice-text">{apiNotice}</span>
        </div>
      )}

      {/* RPG Dialogue UI Container */}
      <div className="dialogue-station">
        {/* Quick Dialogue Choice Prompts */}
        <div className="quick-prompts-row">
          <span className="inquiry-label">INQUIRIES:</span>
          {character.suggestedQuestions.map((question, i) => (
            <button
              key={i}
              className="quick-prompt-pill"
              onClick={() => handleSendMessage(question)}
              disabled={isLoading}
            >
              <span className="pill-index">0{i + 1}</span> {question}
            </button>
          ))}
        </div>

        {/* Active Speech Box */}
        <div className="rpg-dialogue-box" onClick={handleSkipTypewriter}>
          <div className="dialogue-box-header">
            <div className="dialogue-speaker-tag">
              <span className="speaker-symbol">◆</span> {character.name.toUpperCase()}
            </div>
            <div className="dialogue-controls">
              {isSpeaking ? (
                <button
                  className="voice-control-btn stop-voice"
                  onClick={(e) => {
                    e.stopPropagation();
                    stopSpeech();
                  }}
                >
                  ⏹ STOP AUDIO
                </button>
              ) : (
                <button
                  className="voice-control-btn play-voice"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (latestMessage && latestMessage.role === "character") {
                      speakText(latestMessage.content);
                    }
                  }}
                >
                  ▶ SPEAK
                </button>
              )}
            </div>
          </div>

          <div className="dialogue-box-body">
            {isLoading ? (
              <div className="typing-indicator">
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-text">{character.name} is contemplating history...</span>
              </div>
            ) : (
              <p className="dialogue-text">
                {displayedText || (latestMessage && latestMessage.role === "character" ? latestMessage.content : "")}
                {displayedText.length < (latestMessage?.content?.length || 0) && (
                  <span className="typewriter-cursor">▌</span>
                )}
              </p>
            )}
          </div>

          {/* Dialogue Box Corner Accents */}
          <div className="box-corner top-left"></div>
          <div className="box-corner top-right"></div>
          <div className="box-corner bottom-left"></div>
          <div className="box-corner bottom-right"></div>
        </div>

        {/* Input Bar */}
        <form
          className="dialogue-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
        >
          {/* Voice Input Microphone Button */}
          <button
            type="button"
            className={`mic-button ${isListening ? "listening-pulse" : ""}`}
            onClick={handleToggleVoiceInput}
            title={isListening ? "Recording — click to stop" : "Speak via microphone (Sarvam live transcription)"}
            aria-pressed={isListening}
            disabled={isLoading || micStatus === "finishing"}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
              <line x1="12" y1="19" x2="12" y2="23"></line>
              <line x1="8" y1="23" x2="16" y2="23"></line>
            </svg>
            {isListening && <span className="mic-live-tag">{micStatus === "listening" ? "REC" : "…"}</span>}
          </button>

          {/* Message Input Field */}
          <input
            type="text"
            className="message-input-field"
            value={inputText}
            onChange={(e) => updateInput(e.target.value)}
            placeholder={isListening ? "Listening… your words will appear here" : `Ask ${character.name} anything about ${event.year}...`}
            aria-label={`Message to ${character.name}`}
            disabled={isLoading}
          />

          {inputText && (
            <button type="button" className="clear-input-button" onClick={handleClearInput} title="Clear message" aria-label="Clear message">
              ✕
            </button>
          )}

          {/* Send Action Button */}
          <button
            type="submit"
            className="transmit-button"
            disabled={isLoading || !inputText.trim()}
          >
            <span>INQUIRE</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </form>
        {isListening && (
          <div className={`voice-status-line ${voiceActivity ? "hearing" : ""}`} role="status">
            <span className="voice-status-dot"></span>
            {voiceActivity && micStatus === "listening" ? "Hearing you…" : MIC_STATUS_TEXT[micStatus]}
            <span className="voice-status-hint">Edit the text freely. Nothing is sent until you press INQUIRE.</span>
          </div>
        )}
      </div>

      {/* History Log Drawer Modal */}
      {showHistoryModal && (
        <div className="history-modal-overlay" onClick={() => setShowHistoryModal(false)}>
          <div className="history-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="history-modal-header">
              <h3>TRANSMISSION LOG // {character.name.toUpperCase()}</h3>
              <button className="close-btn" onClick={() => setShowHistoryModal(false)}>✕</button>
            </div>
            <div className="history-messages-list">
              {messages.map((m, idx) => (
                <div key={idx} className={`history-message-item ${m.role}`}>
                  <div className="history-meta">
                    <span className="history-sender">
                      {m.role === "character" ? character.name : "Traveler"}
                    </span>
                    <span className="history-time">{m.timestamp}</span>
                  </div>
                  <div className="history-text">{m.content}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
