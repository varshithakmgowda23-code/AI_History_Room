import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import { HISTORICAL_EVENTS } from './data/historyData';
import { EventSelectScreen } from './components/EventSelectScreen';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { InteractionRoom } from './components/InteractionRoom';
import { toggleSound, playWarpSound, playClickSound } from './utils/soundEffects';

function App() {
  const [activeScreen, setActiveScreen] = useState("events"); // "events" | "characters" | "room"
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedCharacter, setSelectedCharacter] = useState(null);
  const [soundOn, setSoundOn] = useState(true);
  const [backendStatus, setBackendStatus] = useState("checking");
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  // Check backend connectivity on mount
  useEffect(() => {
    axios.get("http://127.0.0.1:8000/")
      .then((res) => {
        setBackendStatus("online");
        setGeminiConfigured(Boolean(res.data?.gemini_configured));
      })
      .catch(() => {
        setBackendStatus("offline");
        setGeminiConfigured(false);
      });
  }, []);

  const handleSelectEvent = (event) => {
    playWarpSound();
    setSelectedEvent(event);
    setActiveScreen("characters");
  };

  const handleSelectCharacter = (character) => {
    playWarpSound();
    setSelectedCharacter(character);
    setActiveScreen("room");
  };

  const handleBackToEvents = () => {
    playClickSound();
    setSelectedCharacter(null);
    setSelectedEvent(null);
    setActiveScreen("events");
  };

  const handleBackToCharacters = () => {
    playClickSound();
    setSelectedCharacter(null);
    setActiveScreen("characters");
  };

  const handleToggleAudio = () => {
    const newState = toggleSound();
    setSoundOn(newState);
  };

  return (
    <div className="game-app-wrapper">
      {/* Cinematic Top Ambient Glow and CRT effect */}
      <div className="game-ambient-backdrop"></div>
      <div className="game-vignette"></div>

      {/* Persistent Global Game Header Bar */}
      <header className="global-game-bar">
        <div className="brand-zone" onClick={handleBackToEvents} role="button" tabIndex={0}>
          <div className="brand-logo-icon">🏛️</div>
          <div className="brand-text-block">
            <span className="brand-title">AI HISTORY ROOM</span>
            <span className="brand-sub">CHRONO-TEMPORAL SIMULATOR</span>
          </div>
        </div>

        {/* Global Breadcrumb / Location Indicator */}
        <div className="location-indicator">
          <span className="crumb-item" onClick={handleBackToEvents}>TIME ARCHIVE</span>
          {selectedEvent && (
            <>
              <span className="crumb-separator">/</span>
              <span className="crumb-item" onClick={handleBackToCharacters}>{selectedEvent.name}</span>
            </>
          )}
          {selectedCharacter && (
            <>
              <span className="crumb-separator">/</span>
              <span className="crumb-item active">{selectedCharacter.name}</span>
            </>
          )}
        </div>

        {/* Header Actions */}
        <div className="header-status-zone">
          {/* Backend Status indicator */}
          <div className="backend-status-pill" title={`FastAPI Backend: ${backendStatus}`}>
            <span className={`status-orb ${backendStatus}`}></span>
            <span className="status-label">
              {backendStatus === "online" ? "BACKEND ONLINE" : backendStatus === "checking" ? "CONNECTING..." : "BACKEND OFFLINE"}
            </span>
          </div>

          {/* Gemini API Indicator */}
          <div className={`gemini-status-pill ${geminiConfigured ? "configured" : "demo"}`} title={geminiConfigured ? "Gemini AI Configured" : "Demo Mode Active: Set GEMINI_API_KEY in backend/.env for live AI"}>
            <span className="gemini-icon">✦</span>
            <span className="gemini-label">
              {geminiConfigured ? "GEMINI LIVE" : "DEMO MODE"}
            </span>
          </div>

          {/* Audio FX Toggle */}
          <button
            className="sound-fx-btn"
            onClick={handleToggleAudio}
            title={soundOn ? "Sound Effects: ON" : "Sound Effects: MUTED"}
          >
            {soundOn ? "🔊 FX ON" : "🔇 FX OFF"}
          </button>
        </div>
      </header>

      {/* Main Interactive Screen Router */}
      <main className="game-screen-viewport">
        {activeScreen === "events" && (
          <EventSelectScreen
            events={HISTORICAL_EVENTS}
            onSelectEvent={handleSelectEvent}
          />
        )}

        {activeScreen === "characters" && selectedEvent && (
          <CharacterSelectScreen
            event={selectedEvent}
            onSelectCharacter={handleSelectCharacter}
            onBackToEvents={handleBackToEvents}
          />
        )}

        {activeScreen === "room" && selectedEvent && selectedCharacter && (
          <InteractionRoom
            event={selectedEvent}
            character={selectedCharacter}
            onBackToCharacters={handleBackToCharacters}
            onBackToEvents={handleBackToEvents}
          />
        )}
      </main>
    </div>
  );
}

export default App;
