import React from 'react';
import { CharacterAvatar } from './CharacterAvatars';
import { playClickSound, playWarpSound } from '../utils/soundEffects';

export function CharacterSelectScreen({ event, onSelectCharacter, onBackToEvents }) {
  return (
    <div className="character-select-container">
      {/* Top Bar Navigation */}
      <div className="character-select-nav">
        <button
          className="back-button"
          onClick={() => {
            playClickSound();
            onBackToEvents();
          }}
        >
          <span className="back-arrow">←</span> RETURN TO TIME ARCHIVE
        </button>

        <div className="current-era-display">
          <span className="era-dot" style={{ backgroundColor: event.themeColor }}></span>
          <span className="era-label">{event.year} // {event.name}</span>
        </div>
      </div>

      {/* Screen Header */}
      <div className="character-select-header">
        <div className="roster-badge">ROSTER // HISTORICAL WITNESSES</div>
        <h1 className="character-select-title">SELECT YOUR WITNESS</h1>
        <p className="character-select-subtitle">
          Choose a historical figure to step into their personal chamber and engage in direct conversation.
        </p>
      </div>

      {/* Character Cards Grid */}
      <div className="characters-grid">
        {event.characters.map((char) => (
          <div
            key={char.id}
            className="character-card"
            style={{ "--accent-color": event.themeColor }}
            onClick={() => {
              playWarpSound();
              onSelectCharacter(char);
            }}
            onMouseEnter={playClickSound}
            tabIndex={0}
            role="button"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                playWarpSound();
                onSelectCharacter(char);
              }
            }}
          >
            <div className="character-card-inner">
              {/* Card Aura */}
              <div className="character-card-aura"></div>

              {/* Character Avatar Portrait */}
              <div className="character-avatar-wrapper">
                <CharacterAvatar
                  avatarId={char.avatarId}
                  isSpeaking={false}
                  size="normal"
                />
              </div>

              {/* Character Meta */}
              <div className="character-details">
                <div className="character-title-pill">{char.title}</div>
                <h2 className="character-name">{char.name}</h2>
                <div className="character-role">{char.role}</div>

                <div className="character-quote-box">
                  <span className="quote-mark">“</span>
                  <p className="character-quote">{char.quote}</p>
                </div>

                <div className="character-bio">{char.bio}</div>

                <div className="select-action-bar">
                  <button className="select-character-btn">
                    <span>ENTER CHAMBER</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                  </button>
                </div>
              </div>

              {/* Glowing Corner Accents */}
              <div className="corner-accent top-left"></div>
              <div className="corner-accent top-right"></div>
              <div className="corner-accent bottom-left"></div>
              <div className="corner-accent bottom-right"></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
