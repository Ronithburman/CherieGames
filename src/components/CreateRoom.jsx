import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { getPlayerName, savePlayerName } from '@/utils/clientStorage';
import PeekingBlobs from '@/components/PeekingBlobs';
import { gameAudio } from '@/utils/gameAudio';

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
    <div className="relative min-h-dvh w-full flex flex-col items-center justify-center bg-[#0B0E10] text-[#EEEEEE] font-space px-5 py-8 select-none overflow-x-hidden overflow-y-auto">
      {/* Centered responsive column matching mobile & desktop focus */}
      <div className="w-full max-w-[360px] sm:max-w-[390px] flex flex-col my-auto items-center">
        {/* Display Headline: Baloo 2, 2 lines, coral accent */}
        <div className="font-baloo text-left w-full mb-1 mt-2">
          <div className="text-[34px] sm:text-[38px] font-bold leading-[1.08] tracking-tight">
            <span className="text-white">A room</span>
          </div>
          <div className="text-[34px] sm:text-[38px] font-bold leading-[1.08] tracking-tight">
            <span className="text-[#FC4F49]">for you two</span>
          </div>
        </div>

        {/* Subtitle with ample clearance for the peeking blobs and heart */}
        <p className="font-space text-[15px] sm:text-[16px] text-[#C4C4C4] text-left w-full mb-11 sm:mb-12">
          Share this code with your partner.
        </p>

        {/* Unified Room Code Card with Peeking Mascot Blobs BEHIND the box */}
        <div className="w-full mb-5">
          <label className="block text-left font-space text-sm text-white/70 font-medium mb-2 tracking-wide max-w-[calc(100%-130px)] truncate">
            Your room code
          </label>

          <div className="relative w-full">
            {/* Mascot Blobs peeking from BEHIND the card's top border (70% visible, 30% behind card) */}
            <div className="absolute -top-[48px] sm:-top-[52px] right-3 sm:right-5 z-0 isolate pointer-events-none">
              <PeekingBlobs isFocused={isFocused} />
            </div>

            {/* Display Container: relative z-10 in FRONT of blobs with solid #1A1C1E background */}
            <div className="relative z-10 w-full min-h-[64px] bg-[#1A1C1E] border-[1.5px] border-[#343434] rounded-[10px] px-3 sm:px-4 py-3 flex items-center justify-between gap-2 sm:gap-3">
              <span
                id="room-code-display"
                data-code={roomCode || ''}
                className="font-mono text-[17px] min-[360px]:text-[19px] min-[390px]:text-[22px] sm:text-[24px] font-bold text-white tracking-[0.08em] min-[360px]:tracking-[0.12em] sm:tracking-[0.18em] whitespace-nowrap select-all shrink-0 pl-0.5"
              >
                {formattedCode}
              </span>

              <button
                id="btn-copy-code"
                type="button"
                onClick={handleCopy}
                onMouseEnter={() => gameAudio.hover()}
                disabled={!roomCode}
                className="btn-tactile-secondary shrink-0 h-[38px] px-3 sm:px-3.5 rounded-[6px] flex items-center gap-1.5 font-space text-[12px] sm:text-[13px] font-medium cursor-pointer"
                title="Copy invite link to clipboard"
              >
                {copied ? (
                  <>
                    <Check size={14} className="text-[#38BDF8]" />
                    <span className="text-[#38BDF8] font-semibold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} className="text-[#C4C4C4]" />
                    <span className="text-white/90">Copy link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Your Name Card */}
        <div className="w-full mb-7">
          <label
            htmlFor="create-player-name-input"
            className="block text-left font-space text-sm text-white/70 font-medium mb-2 tracking-wide"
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
            className={`w-full h-[54px] bg-[#1A1C1E] border-[1.5px] border-[#343434] focus:border-[#FC4F49] rounded-[10px] px-4 font-space text-[16px] text-white placeholder-white/25 outline-none transition-colors ${isShaking ? 'animate-shake border-[#FC4F49]' : ''}`}
          />
        </div>

        {/* Primary Action Button: 3D Tactile GO TO ROOM (54px height, rounded-[8px]) */}
        <button
          id="btn-go-to-room"
          type="button"
          onClick={handleContinue}
          disabled={!roomCode}
          className="btn-tactile-primary w-full h-[54px] font-space font-bold text-[16px] uppercase tracking-wider rounded-[8px] flex items-center justify-center cursor-pointer"
        >
          {roomCode ? (
            'GO TO ROOM'
          ) : (
            <span className="flex items-center justify-center gap-2 text-white/50">
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Creating room...
            </span>
          )}
        </button>

        {/* Secondary Action: Back to home placed below primary CTA */}
        <button
          id="btn-create-back"
          type="button"
          onClick={() => { gameAudio.pop(); onBack(); }}
          onMouseEnter={() => gameAudio.hover()}
          className="group w-full mt-4 py-2.5 flex items-center justify-center gap-1.5 text-[#C4C4C4] hover:text-white transition-colors font-space text-[14px] sm:text-[15px] font-medium cursor-pointer"
          aria-label="Back to home"
        >
          <span className="text-[16px] transition-transform duration-150 group-hover:-translate-x-0.5">←</span>
          <span>Back to home</span>
        </button>
      </div>
    </div>
  );
}
