import React, { useState } from 'react';

/**
 * InstallBanner
 *
 * A small, dismissible slide-up banner that prompts the user to install
 * cherie games to their home screen.
 *
 * Props:
 *   isIos         – if true, show manual iOS instructions instead of native prompt
 *   onInstall     – called when user taps the install action (Android)
 *   onDismiss     – called when user taps ✕
 */
export default function InstallBanner({ isIos, onInstall, onDismiss }) {
  // iOS: show the how-to instructions inline after tapping the action
  const [showIosInstructions, setShowIosInstructions] = useState(false);

  const handleAction = () => {
    if (isIos) {
      setShowIosInstructions(true);
    } else {
      onInstall();
    }
  };

  return (
    <div
      role="region"
      aria-label="Install app banner"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 60,
        // Slide up from below
        animation: 'pwa-banner-slide-up 280ms cubic-bezier(0.22, 1, 0.36, 1) both',
      }}
    >
      {/* ── Keyframes injected inline (no build-time CSS needed) ─────────── */}
      <style>{`
        @keyframes pwa-banner-slide-up {
          from { transform: translateY(100%); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>

      <div
        style={{
          backgroundColor: '#191919',
          color: '#EFE7DB',
          fontFamily: "'Roboto Mono', monospace",
          fontSize: '0.8125rem',
          lineHeight: 1.45,
          padding: '0.875rem 1rem 0.875rem 1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          // Safe area for iPhones with home indicator
          paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom))',
        }}
      >
        {/* ── Row 1: message + dismiss button ─────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
          <span style={{ flex: 1 }}>
            {showIosInstructions ? (
              <>
                Tap the{' '}
                <strong style={{ color: '#CF005A' }}>Share</strong>
                {' '}icon{' '}
                <span aria-label="Share icon">⎙</span>
                {' '}at the bottom of Safari, then tap{' '}
                <strong style={{ color: '#CF005A' }}>"Add to Home Screen"</strong>
                {' '}♡
              </>
            ) : (
              <>
                Add{' '}
                <strong style={{ color: '#CF005A' }}>cherie games</strong>
                {' '}to your home screen for quick access
              </>
            )}
          </span>

          {/* Dismiss (✕) button */}
          <button
            onClick={onDismiss}
            aria-label="Dismiss install banner"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#EFE7DB',
              cursor: 'pointer',
              fontSize: '1.1rem',
              lineHeight: 1,
              padding: '0 0 0 0.25rem',
              flexShrink: 0,
              opacity: 0.7,
            }}
          >
            ✕
          </button>
        </div>

        {/* ── Row 2: install action (hidden once iOS instructions are shown) */}
        {!showIosInstructions && (
          <div>
            <button
              onClick={handleAction}
              style={{
                background: '#CF005A',
                color: '#fff',
                border: 'none',
                fontFamily: "'Roboto Mono', monospace",
                fontSize: '0.75rem',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                padding: '0.4rem 0.875rem',
                cursor: 'pointer',
                boxShadow: '3px 3px 0px rgba(0,0,0,0.6)',
                transition: 'transform 80ms ease, box-shadow 80ms ease',
                WebkitTapHighlightColor: 'transparent',
              }}
              onPointerDown={(e) => {
                e.currentTarget.style.transform = 'translate(1px, 1px)';
                e.currentTarget.style.boxShadow = '2px 2px 0px rgba(0,0,0,0.6)';
              }}
              onPointerUp={(e) => {
                e.currentTarget.style.transform = '';
                e.currentTarget.style.boxShadow = '3px 3px 0px rgba(0,0,0,0.6)';
              }}
            >
              {isIos ? 'How?' : 'Install'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
