import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { ThreeCanvas } from './ThreeCanvas';
import { playClickSound, playDialogueBeep, playChimeSound } from '../utils/soundEffects';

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
  const [isListening, setIsListening] = useState(false);
  const [displayedText, setDisplayedText] = useState(character.greeting);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [apiNotice, setApiNotice] = useState(null);

  const typewriterRef = useRef(null);
  const recognitionRef = useRef(null);
  const currentUtteranceRef = useRef(null);

  // Initialize Speech Synthesis for the latest character message
  const speakText = useCallback((text) => {
    if (!speechEnabled || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      // Remove demo mode bracketed header if present from spoken audio
      const cleanText = text.replace(/\[.*?\]/g, '').trim();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.pitch = character.pitch || 1.0;
      utterance.rate = character.rate || 0.92;

      // Select suitable English voice if available
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        const preferred = voices.find(v => v.lang.startsWith('en') && (
          character.name.includes("Marie") || character.name.includes("Molly") || character.name.includes("Margaret")
            ? v.name.toLowerCase().includes("female") || v.name.toLowerCase().includes("zira")
            : v.name.toLowerCase().includes("male") || v.name.toLowerCase().includes("david")
        ));
        if (preferred) utterance.voice = preferred;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
      };

      currentUtteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  }, [speechEnabled, character]);

  // Stop character speech
  const stopSpeech = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  // Initialize Speech Recognition (Web Speech API - 100% free)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInputText(transcript);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      stopSpeech();
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [stopSpeech]);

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

  // Toggle microphone recording
  const handleToggleVoiceInput = () => {
    playClickSound();
    if (!recognitionRef.current) {
      alert("Voice input is not supported in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      stopSpeech();
      setInputText("");
      try {
        recognitionRef.current.start();
      } catch {
        // already started
      }
    }
  };

  // Send message to backend
  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    playClickSound();
    stopSpeech();
    setInputText("");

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
        setApiNotice("Notice: Running in Demo Historical Mode. Set GEMINI_API_KEY in backend/.env for real-time generative responses.");
      } else {
        setApiNotice(null);
      }

      setMessages(prev => [...prev, characterReply]);
      playChimeSound();
    } catch (error) {
      console.error("Backend request failed:", error);
      // Graceful fallback dialogue if backend is completely down
      const fallbackReply = {
        role: "character",
        content: `[Backend Offline - Ensure 'uvicorn main:app' is running on port 8000]\n\nI remain here in the halls of ${event.year}. It seems our temporal transmission failed to connect to the backend server.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isDemo: true
      };
      setMessages(prev => [...prev, fallbackReply]);
      setApiNotice("Backend connection failed. Please ensure your FastAPI backend is running on http://127.0.0.1:8000.");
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
        {/* 3D Historical Character & Authentic Static 3D Environment */}
        <div className="three-d-stage-container">
          <ThreeCanvas
            eventId={event.id}
            characterId={character.avatarId}
            isSpeaking={isSpeaking}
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
            title={isListening ? "Listening... Click to stop" : "Speak via Microphone (Voice Input)"}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
              <line x1="12" y1="19" x2="12" y2="23"></line>
              <line x1="8" y1="23" x2="16" y2="23"></line>
            </svg>
            {isListening && <span className="mic-live-tag">REC</span>}
          </button>

          {/* Message Input Field */}
          <input
            type="text"
            className="message-input-field"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={isListening ? "Listening to your voice..." : `Ask ${character.name} anything about ${event.year}...`}
            disabled={isLoading}
          />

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
