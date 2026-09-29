import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';

export default function GameChat({ roomCode, socket }) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  const [incomingMessage, setIncomingMessage] = useState(null);
  const [isFading, setIsFading] = useState(false);

  const inputRef = useRef(null);
  const fadeTimerRef = useRef(null);
  const hideTimerRef = useRef(null);

  // Clear timers helper
  const clearTimers = () => {
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  // Auto-focus input when opened
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  // Listen for programmatic trigger to open chat (e.g. from game disagreement prompts)
  useEffect(() => {
    const handleTriggerOpen = () => {
      setIsOpen(true);
    };
    window.addEventListener('open_game_chat', handleTriggerOpen);
    return () => {
      window.removeEventListener('open_game_chat', handleTriggerOpen);
    };
  }, []);

  // Listen for incoming chat messages
  useEffect(() => {
    if (!socket) return;

    const handleIncomingChat = ({ text: messageText }) => {
      if (!messageText) return;

      // No sound or vibration to stay completely discreet
      clearTimers();
      setIncomingMessage(messageText);
      setIsFading(false);

      // Auto-hide after 5 seconds with ~200ms fade right before disappearing
      fadeTimerRef.current = setTimeout(() => {
        setIsFading(true);
      }, 4800);

      hideTimerRef.current = setTimeout(() => {
        setIncomingMessage(null);
        setIsFading(false);
      }, 5000);
    };

    socket.on('game_chat', handleIncomingChat);

    return () => {
      socket.off('game_chat', handleIncomingChat);
      clearTimers();
    };
  }, [socket]);

  // Gesture 1: Tapping the incoming message bubble directly dismisses just that message instantly (no animation)
  const handleBubbleClick = () => {
    clearTimers();
    setIncomingMessage(null);
    setIsFading(false);
  };

  const hasActiveOverlay = isOpen || incomingMessage !== null;

  // Gesture 2: Tapping the FAB while open OR message showing instantly hides everything in one tap (zero delay)
  const handleFabClick = () => {
    if (hasActiveOverlay) {
      clearTimers();
      setIncomingMessage(null);
      setIsFading(false);
      setIsOpen(false);
      setText('');
    } else {
      setIsOpen(true);
    }
  };

  const handleSend = (e) => {
    if (e) e.preventDefault();
    const trimmed = text.trim().slice(0, 160);
    if (trimmed && socket && roomCode) {
      socket.emit('game_chat', { code: roomCode, text: trimmed });
    }
    setText('');
    setIsOpen(false);
  };

  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex flex-col items-end pointer-events-none select-none font-mono"
      style={{ position: 'fixed', right: '16px', bottom: '16px', zIndex: 50 }}
    >
      {/* Incoming message bubble — positioned above FAB */}
      {incomingMessage && (
        <div
          onClick={handleBubbleClick}
          title="Tap to dismiss"
          className={`pointer-events-auto mb-2 max-w-[240px] sm:max-w-[280px] cursor-pointer rounded-2xl rounded-br-sm border border-white/15 bg-dark-panel px-3.5 py-2 shadow-2xl text-left ${
            isFading ? 'opacity-0 transition-opacity duration-200' : 'opacity-100'
          }`}
        >
          <p className="text-xs text-white/90 break-words leading-relaxed font-mono">
            {incomingMessage}
          </p>
        </div>
      )}

      {/* Pill-shaped input row */}
      {isOpen && (
        <form
          onSubmit={handleSend}
          className="pointer-events-auto mb-2 flex items-center gap-1.5 rounded-full border border-white/15 bg-dark-panel p-1.5 pl-3.5 shadow-2xl"
        >
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={160}
            placeholder="Discreet message..."
            className="w-44 sm:w-56 bg-transparent text-xs text-white placeholder-white/40 focus:outline-none font-mono"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-all"
            title="Send"
            aria-label="Send message"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      )}

      {/* Collapsed FAB button */}
      <button
        type="button"
        onClick={handleFabClick}
        className={`pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-dark-panel text-white/80 shadow-lg hover:text-white active:scale-95 transition-all ${
          hasActiveOverlay ? 'border-white/30 text-white' : ''
        }`}
        title={hasActiveOverlay ? 'Dismiss / panic hide' : 'Open in-game chat'}
        aria-label={hasActiveOverlay ? 'Dismiss chat' : 'Open chat'}
      >
        {hasActiveOverlay ? (
          <X className="w-4 h-4" />
        ) : (
          <MessageCircle className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}
