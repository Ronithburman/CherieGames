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
      className="fixed bottom-4 left-4 right-4 z-[60] flex flex-col gap-3 rounded-2xl border-[3px] border-ink bg-cream p-4 font-rubik text-ink shadow-[6px_6px_0_var(--ink)]"
      style={{
        // Slide up from below
        animation: 'pwa-banner-slide-up 350ms cubic-bezier(0.175, 0.885, 0.32, 1.275) both',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* ── Keyframes injected inline ─────────── */}
      <style>{`
        @keyframes pwa-banner-slide-up {
          from { transform: translateY(150%); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>

      {/* ── Row 1: message + dismiss button ─────────────────────────── */}
      <div className="flex items-start gap-2">
        <span className="flex-1 text-[15px] font-bold leading-tight">
          {showIosInstructions ? (
            <>
              Tap the{' '}
              <strong className="text-coral px-1">Share</strong>
              icon{' '}
              <span aria-label="Share icon" className="inline-block border-2 border-ink rounded px-1 text-xs">⎙</span>
              {' '}at the bottom of Safari, then tap{' '}
              <strong className="text-coral px-1">&quot;Add to Home Screen&quot;</strong>
              ♡
            </>
          ) : (
            <>
              Add{' '}
              <strong className="text-coral px-1 text-lg">cherie games</strong>
              to your home screen for quick access.
            </>
          )}
        </span>

        {/* Dismiss (✕) button */}
        <button
          onClick={onDismiss}
          aria-label="Dismiss install banner"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-white shadow-[2px_2px_0_var(--ink)] transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none hover:bg-yellow"
        >
          <span className="text-xl font-black text-ink leading-none mt-[-2px]">✕</span>
        </button>
      </div>

      {/* ── Row 2: install action (hidden once iOS instructions are shown) */}
      {!showIosInstructions && (
        <div className="mt-1 flex justify-end">
          <button
            onClick={handleAction}
            className="flex items-center justify-center rounded-xl border-[3px] border-ink bg-pink px-6 py-2 font-space text-[14px] font-bold uppercase tracking-widest text-ink shadow-[4px_4px_0_var(--ink)] transition-all hover:bg-coral hover:text-white active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
          >
            {isIos ? 'How?' : 'Install'}
          </button>
        </div>
      )}
    </div>
  );
}

