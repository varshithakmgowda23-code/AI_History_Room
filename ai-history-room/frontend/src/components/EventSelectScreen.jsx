import React from 'react';
import { playClickSound } from '../utils/soundEffects';

export function EventSelectScreen({ events, onSelectEvent }) {
  const getEventArtwork = (id) => {
    switch (id) {
      case "indian-independence-1947":
        return (
          <div className="event-art indian-independence-art">
            <div className="art-sun"></div>
            <div className="art-fort-silhouette"></div>
            <div className="art-rays"></div>
          </div>
        );
      case "world-war-2":
        return (
          <div className="event-art ww2-art">
            <div className="art-searchlight left"></div>
            <div className="art-searchlight right"></div>
            <div className="art-radar"></div>
          </div>
        );
      case "french-revolution-1789":
        return (
          <div className="event-art french-rev-art">
            <div className="art-torch-glow"></div>
            <div className="art-tricolor-banner"></div>
            <div className="art-bastille-silhouette"></div>
          </div>
        );
      case "titanic-1912":
        return (
          <div className="event-art titanic-art">
            <div className="art-iceberg"></div>
            <div className="art-ocean-waves"></div>
            <div className="art-cold-stars"></div>
          </div>
        );
      case "moon-landing-1969":
        return (
          <div className="event-art moon-art">
            <div className="art-earth-orbit"></div>
            <div className="art-lunar-craters"></div>
            <div className="art-starfield"></div>
          </div>
        );
      default:
        return <div className="event-art default-art"></div>;
    }
  };

  return (
    <div className="event-select-container">
      <div className="game-header">
        <div className="header-badge">HISTORICAL CHRONICLES // ARCHIVE OF ERAS</div>
        <h1 className="game-title">CHOOSE A HISTORICAL ERA</h1>
        <p className="game-subtitle">
          Step across the threshold of time and converse directly with those who shaped human destiny.
        </p>
      </div>

      <div className="events-grid">
        {events.map((evt, index) => (
          <div
            key={evt.id}
            className="event-card"
            style={{ "--accent-color": evt.themeColor }}
            onClick={() => {
              playClickSound();
              onSelectEvent(evt);
            }}
            onMouseEnter={playClickSound}
            tabIndex={0}
            role="button"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                onSelectEvent(evt);
              }
            }}
          >
            <div className="event-card-inner">
              {/* Background Art */}
              <div className="event-card-art-container">
                {getEventArtwork(evt.id)}
                <div className="event-art-overlay"></div>
              </div>

              {/* Card Meta Badge */}
              <div className="card-top-row">
                <span className="era-badge">{evt.era}</span>
                <span className="year-pill">{evt.year}</span>
              </div>

              {/* Event Content */}
              <div className="card-info">
                <div className="card-index">0{index + 1} // ERA</div>
                <h2 className="event-name">{evt.name}</h2>
                <p className="event-tagline">{evt.tagline}</p>

                <div className="card-footer">
                  <span className="character-count-tag">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    {evt.characters.length} Key Witnesses
                  </span>
                  <span className="enter-button">
                    ENTER ERA <span className="arrow">→</span>
                  </span>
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
