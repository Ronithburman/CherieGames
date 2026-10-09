import React, { useState } from 'react';
import { getPlayerName, savePlayerName } from '@/utils/clientStorage';
import PeekingBlobs from '@/components/PeekingBlobs';
import { gameAudio } from '@/utils/gameAudio';
import { ArrowLeft } from 'lucide-react';
import Button from './ui/Button';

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
    <div className="relative min-h-dvh w-full flex flex-col items-center justify-center bg-bg text-ink font-space px-5 py-8 select-none overflow-x-hidden overflow-y-auto">
      
      {/* Back Button */}
      <div className="absolute top-0 left-0 w-full p-[max(env(safe-area-inset-top),16px)] pl-[max(env(safe-area-inset-left),16px)] flex justify-start z-20">
        <button
          onClick={() => { gameAudio.pop(); onBack(); }}
          className="w-[44px] h-[44px] rounded-full bg-cream border-[3px] border-ink flex items-center justify-center shadow-[3px_3px_0_var(--ink)] transition-all hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)]"
          aria-label="Go back"
        >
          <ArrowLeft className="w-6 h-6 text-ink stroke-[3px]" />
        </button>
      </div>

      {/* Centered responsive column matching mobile & desktop focus */}
      <div className="w-full max-w-[360px] sm:max-w-[390px] flex flex-col my-auto items-center z-10">
        {/* Display Headline */}
        <div className="font-rubik text-center w-full mb-1 mt-2">
          <div className="text-[34px] sm:text-[42px] font-black leading-[1.05] tracking-tight uppercase text-headline">
            Meet
          </div>
          <div className="text-[34px] sm:text-[42px] font-black leading-[1.05] tracking-tight uppercase text-white" style={{ WebkitTextStroke: '1.5px var(--ink)' }}>
            your person
          </div>
        </div>

        {/* Subtitle */}
        <p className="font-space text-[16px] font-bold text-ink/70 text-center w-full mb-11 sm:mb-12 mt-1">
          Enter the code they shared with you.
        </p>

        <form onSubmit={handleSubmit} className="w-full flex flex-col items-center">
          {/* Room Code Card with Peeking Mascot Blobs BEHIND the box */}
          <div className="w-full mb-5 relative">
            <label
              htmlFor="join-room-code-input"
              className="block text-center font-rubik font-black uppercase text-sm text-ink mb-2 tracking-wide"
            >
              Enter Code
            </label>

            <div className="relative w-full">
              <div className="absolute -top-[48px] sm:-top-[52px] right-3 sm:right-5 z-0 isolate pointer-events-none">
                <PeekingBlobs isFocused={isFocused} />
              </div>

              <div className="relative z-10 w-full min-h-[64px] bg-cream border-[3px] border-ink rounded-[12px] px-3 sm:px-4 py-2 flex items-center justify-between gap-2 sm:gap-3 shadow-[4px_4px_0_#FC4F49]">
                <input
                  id="join-room-code-input"
                  type="text"
                  value={code}
                  onChange={handleCodeChange}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  placeholder="CODE"
                  maxLength={6}
                  className="w-full h-[48px] bg-transparent font-space text-[24px] sm:text-[28px] font-black text-ink text-center tracking-[0.2em] placeholder-ink/30 outline-none uppercase uppercase"
                />
              </div>
            </div>
          </div>

          {/* Your Name Card */}
          <div className="w-full mb-6">
            <label
              htmlFor="join-player-name-input"
              className="block text-center font-rubik font-black uppercase text-sm text-ink mb-2 tracking-wide"
            >
              Your name
            </label>
            <input
              id="join-player-name-input"
              type="text"
              value={name}
              onChange={e => setName(e.target.value.slice(0, 20))}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="e.g. Liam"
              maxLength={20}
              className={`w-full h-[60px] bg-cream border-[3px] border-ink focus:border-coral rounded-[12px] px-5 font-space font-bold text-[18px] text-ink placeholder-ink/40 outline-none transition-colors shadow-[4px_4px_0_#F6D56A] ${isShaking ? 'animate-[shake_0.3s_ease-in-out] border-coral' : ''}`}
            />
          </div>

          {/* Error Message */}
          <div className="h-[40px] flex items-center justify-center w-full mb-2">
            {error && (
              <p className="text-coral text-[14px] font-space font-bold bg-coral/10 px-3 py-1.5 rounded-md border-[2px] border-coral">
                {error}
              </p>
            )}
          </div>

          {/* Primary Action Button */}
          <Button
            id="btn-join-room"
            variant="coral"
            type="submit"
            disabled={isLoading || code.length !== 6 || !name.trim()}
            className="w-full"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="inline-block h-5 w-5 animate-spin rounded-full border-[3px] border-ink border-t-transparent" />
                Joining...
              </span>
            ) : (
              'ENTER ROOM'
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
