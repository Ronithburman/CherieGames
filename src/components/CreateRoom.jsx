import React, { useState } from 'react';
import { Copy, Check, ArrowLeft } from 'lucide-react';
import { getPlayerName, savePlayerName } from '@/utils/clientStorage';
import PeekingBlobs from '@/components/PeekingBlobs';
import { gameAudio } from '@/utils/gameAudio';
import Button from './ui/Button';

export default function CreateRoom({ roomCode, onContinue, onBack }) {
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState(() => getPlayerName() || '');
  const [isFocused, setIsFocused] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  const triggerShake = () => {
    gameAudio.error();
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 300);
  };

  const handleCopy = async () => {
    if (!roomCode) return;
    try {
      const inviteLink = `${window.location.origin}/?join=${roomCode}`;
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      gameAudio.copy();
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy invite link:', err);
    }
  };

  const handleContinue = () => {
    if (!name.trim()) {
      triggerShake();
      return;
    }
    gameAudio.pop();
    // Save name before entering room so socketService uses it
    savePlayerName(name);
    onContinue();
  };

  const formattedCode = roomCode ? roomCode.split('').join('\u00A0') : '—\u00A0—\u00A0—\u00A0—\u00A0—\u00A0—';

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
            A room
          </div>
          <div className="text-[34px] sm:text-[42px] font-black leading-[1.05] tracking-tight uppercase text-white" style={{ WebkitTextStroke: '1.5px var(--ink)' }}>
            for you two
          </div>
        </div>

        {/* Subtitle */}
        <p className="font-space text-[16px] font-bold text-ink/70 text-center w-full mb-11 sm:mb-12 mt-1">
          Share this code with your partner.
        </p>

        {/* Unified Room Code Card with Peeking Mascot Blobs BEHIND the box */}
        <div className="w-full mb-6 relative">
          <label className="block text-center font-rubik font-black uppercase text-sm text-ink mb-2 tracking-wide">
            Your room code
          </label>

          <div className="relative w-full">
            {/* Mascot Blobs peeking from BEHIND the card's top border */}
            <div className="absolute -top-[48px] sm:-top-[52px] right-3 sm:right-5 z-0 isolate pointer-events-none">
              <PeekingBlobs isFocused={isFocused} />
            </div>

            {/* Display Container: relative z-10 in FRONT of blobs */}
            <div className="relative z-10 w-full min-h-[64px] bg-cream border-[3px] border-ink rounded-[12px] px-3 sm:px-4 py-3 flex items-center justify-between gap-2 sm:gap-3 shadow-[4px_4px_0_#FC4F49]">
              <span
                id="room-code-display"
                data-code={roomCode || ''}
                className="font-space text-[17px] min-[360px]:text-[19px] min-[390px]:text-[22px] sm:text-[24px] font-black text-ink tracking-[0.08em] min-[360px]:tracking-[0.12em] sm:tracking-[0.18em] whitespace-nowrap select-all shrink-0 pl-1"
              >
                {formattedCode}
              </span>

              <button
                id="btn-copy-code"
                type="button"
                onClick={handleCopy}
                onMouseEnter={() => gameAudio.hover()}
                disabled={!roomCode}
                className="shrink-0 h-[40px] px-3 sm:px-4 rounded-[8px] flex items-center gap-1.5 font-space text-[13px] sm:text-[14px] font-bold cursor-pointer bg-yellow border-[2px] border-ink hover:bg-coral transition-colors shadow-[2px_2px_0_var(--ink)]"
                title="Copy invite link to clipboard"
              >
                {copied ? (
                  <>
                    <Check size={16} className="text-ink stroke-[3px]" />
                    <span className="text-ink font-black uppercase">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={16} className="text-ink stroke-[2.5px]" />
                    <span className="text-ink font-black uppercase">Copy link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Your Name Card */}
        <div className="w-full mb-8">
          <label
            htmlFor="create-player-name-input"
            className="block text-center font-rubik font-black uppercase text-sm text-ink mb-2 tracking-wide"
          >
            Your name
          </label>
          <input
            id="create-player-name-input"
            type="text"
            value={name}
            onChange={e => setName(e.target.value.slice(0, 20))}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="e.g. Maya"
            maxLength={20}
            className={`w-full h-[60px] bg-cream border-[3px] border-ink focus:border-coral rounded-[12px] px-5 font-space font-bold text-[18px] text-ink placeholder-ink/40 outline-none transition-colors shadow-[4px_4px_0_#F6D56A] ${isShaking ? 'animate-[shake_0.3s_ease-in-out] border-coral' : ''}`}
          />
        </div>

        {/* Primary Action Button */}
        <Button
          id="btn-go-to-room"
          variant="pink"
          onClick={handleContinue}
          disabled={!roomCode}
        >
          {roomCode ? (
            'GO TO ROOM'
          ) : (
            <span className="flex items-center justify-center gap-2">
              <span className="inline-block h-5 w-5 animate-spin rounded-full border-[3px] border-ink border-t-transparent" />
              Creating room...
            </span>
          )}
        </Button>
      </div>
    </div>
  );
}
