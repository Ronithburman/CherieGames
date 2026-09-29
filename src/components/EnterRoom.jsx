import React, { useState } from 'react';
import { getPlayerName, savePlayerName } from '@/utils/clientStorage';
import PeekingBlobs from '@/components/PeekingBlobs';
import { gameAudio } from '@/utils/gameAudio';

export default function EnterRoom({ onJoin, onBack, initialCode = '' }) {
  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState(() => getPlayerName() || '');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  const triggerShake = () => {
    gameAudio.error();
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 300);
  };

  const handleCodeChange = (e) => {
    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    setCode(value);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (code.length !== 6) {
      setError('Room code must be 6 characters');
      triggerShake();
      return;
    }
    
    if (!name.trim()) {
      setError('Please enter your name');
      triggerShake();
      return;
    }

    gameAudio.pop();

    // Save name before joining so socketService picks it up
    savePlayerName(name);

    setIsLoading(true);
    setError(null);

    try {
      const result = await onJoin(code);

      if (!result.ok) {
        const errorMessages = {
          invalid_code: 'Room code not found. Double-check the code?',
          room_full: 'This room is already full (2 players max).',
          rate_limited: 'A bit too fast! Please wait a moment and try again.',
          not_connected: 'Connection lost. Please refresh and try again.',
          network_error: 'Network glitch. Please check your connection.',
        };
        setError(errorMessages[result.error] || 'Room code not found. Double-check the code?');
        triggerShake();
      } else {
        gameAudio.launch();
      }
    } catch {
      setError('Something unexpected happened. Please try again.');
      triggerShake();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-dvh w-full flex flex-col items-center justify-center bg-[#0B0E10] text-[#EEEEEE] font-space px-5 py-8 select-none overflow-x-hidden overflow-y-auto">
      {/* Centered responsive column matching mobile & desktop focus */}
      <div className="w-full max-w-[360px] sm:max-w-[390px] flex flex-col my-auto items-center">
        {/* Display Headline: Baloo 2, 2 lines, coral accent */}
        <div className="font-baloo text-left w-full mb-1 mt-2">
          <div className="text-[34px] sm:text-[38px] font-bold leading-[1.08] tracking-tight">
            <span className="text-white">Meet</span>
          </div>
          <div className="text-[34px] sm:text-[38px] font-bold leading-[1.08] tracking-tight">
            <span className="text-[#FC4F49]">your person</span>
          </div>
        </div>

        {/* Subtitle with ample clearance for the peeking blobs and heart */}
        <p className="font-space text-[15px] sm:text-[16px] text-[#C4C4C4] text-left w-full mb-11 sm:mb-12">
          Enter the code they shared with you.
        </p>

        <form onSubmit={handleSubmit} className="w-full flex flex-col">
          {/* Room Code Card with Peeking Mascot Blobs BEHIND the box */}
          <div className="w-full mb-5">
            <div className="flex items-center gap-2 mb-2 max-w-[calc(100%-130px)]">
              <label
                htmlFor="join-room-code-input"
                className="block text-left font-space text-sm text-white/70 font-medium tracking-wide shrink-0"
              >
                Room code
              </label>
              <span className="font-mono text-xs text-white/40 truncate">
                {code.length === 6 ? (
                  <span className="text-[#38BDF8] font-medium">Ready</span>
                ) : (
                  `(${code.length}/6)`
                )}
              </span>
            </div>

            <div className="relative w-full">
              {/* Mascot Blobs peeking from BEHIND the input box (70% visible, 30% behind card) */}
              <div className="absolute -top-[48px] sm:-top-[52px] right-3 sm:right-5 z-0 isolate pointer-events-none">
                <PeekingBlobs isFocused={isFocused} />
              </div>

              <input
                id="join-room-code-input"
                type="text"
                value={code}
                onChange={handleCodeChange}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                placeholder="ABC123"
                disabled={isLoading}
                className={`relative z-10 w-full h-[58px] bg-[#1A1C1E] border-[1.5px] border-[#343434] focus:border-[#FC4F49] rounded-[10px] px-4 text-center font-mono text-[24px] font-bold uppercase tracking-[0.25em] text-white placeholder-white/20 outline-none transition-colors disabled:opacity-50 ${isShaking ? 'animate-shake' : ''}`}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck="false"
                maxLength={6}
              />
            </div>
          </div>

          {/* Calm, non-apologetic inline notice without loud red boxes */}
          {error && (
            <div className="mb-4 w-full flex items-center justify-center gap-2 rounded-[8px] bg-[#1A1C1E] border border-[#FC4F49]/40 px-3.5 py-2.5 text-[14px] text-[#FC4F49] text-center font-space leading-snug">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FC4F49] shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Your Name Card */}
          <div className="w-full mb-7">
            <label
              htmlFor="join-player-name-input"
              className="block text-left font-space text-sm text-white/70 font-medium mb-2 tracking-wide"
            >
              Your name
            </label>
            <input
              id="join-player-name-input"
              type="text"
              value={name}
              onChange={e => setName(e.target.value.slice(0, 20))}
              placeholder="e.g. Maya"
              maxLength={20}
              className={`w-full h-[54px] bg-[#1A1C1E] border-[1.5px] border-[#343434] focus:border-[#FC4F49] rounded-[10px] px-4 font-space text-[16px] text-white placeholder-white/25 outline-none transition-colors ${isShaking && !name.trim() ? 'animate-shake border-[#FC4F49]' : ''}`}
            />
          </div>

          {/* Primary Action Button: 3D Tactile JOIN ROOM (54px height, rounded-[8px]) */}
          <button
            id="btn-join-room"
            type="submit"
            disabled={code.length !== 6 || isLoading}
            className="btn-tactile-primary w-full h-[54px] font-space font-bold text-[16px] uppercase tracking-wider rounded-[8px] flex items-center justify-center cursor-pointer"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#FC4F49]/30 border-t-[#FC4F49]" />
                Joining...
              </span>
            ) : (
              'JOIN ROOM'
            )}
          </button>

          {/* Secondary Action: Back to home placed below primary CTA */}
          <button
            id="btn-join-back"
            type="button"
            onClick={() => { gameAudio.pop(); onBack(); }}
            onMouseEnter={() => gameAudio.hover()}
            className="group w-full mt-4 py-2.5 flex items-center justify-center gap-1.5 text-[#C4C4C4] hover:text-white transition-colors font-space text-[14px] sm:text-[15px] font-medium cursor-pointer"
            aria-label="Back to home"
          >
            <span className="text-[16px] transition-transform duration-150 group-hover:-translate-x-0.5">←</span>
            <span>Back to home</span>
          </button>
        </form>
      </div>
    </div>
  );
}
