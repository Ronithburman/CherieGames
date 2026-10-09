import React, { Component, useState, useEffect } from 'react';
import TicTacToe from './games/TicTacToe';
import Connect4 from './games/Connect4';
import Chess from './games/Chess';
import Checkers from './games/Checkers';
import SudokuRace from './games/SudokuRace';
import MiniSudokuRace from './games/MiniSudokuRace';
import MemoryRace from './games/MemoryRace';
import SlidingPuzzle from './games/SlidingPuzzle';
import DotsAndBoxes from './games/DotsAndBoxes';
import ThisOrThat from './games/ThisOrThat';
import BombParty from './games/BombParty';
import Battleship from './games/Battleship';

import WhoKnowsBetter from './games/WhoKnowsBetter';
import GameChat from './GameChat';

// ─── Error Boundary ───────────────────────────────────────────────────────────
// Catches any JS errors thrown inside game components and shows a safe fallback
// instead of crashing the whole app.

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('[GameContainer] A game component threw an error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh flex-col bg-bg text-headline font-space items-center justify-center gap-4 px-6 text-center">
          <p className="text-5xl drop-shadow-md">⚠️</p>
          <p className="text-coral text-2xl font-rubik font-black uppercase tracking-tight">Something went wrong!</p>
          <p className="text-headline/70 text-sm font-bold max-w-xs">
            An unexpected error occurred. Your score is saved. Please go back to the lobby.
          </p>
          <button
            onClick={this.props.onExit}
            className="mt-2 rounded-[12px] bg-coral border-[3px] border-ink px-6 py-3 text-sm font-rubik font-black uppercase tracking-wide text-ink transition-all shadow-[4px_4px_0_var(--ink)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[5px_5px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            ← Back to Lobby
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Game Container ───────────────────────────────────────────────────────────

export default function GameContainer({ gameType, roomCode, mySlot, clientId, presence, socket, onExit, initialGameState }) {
  // 1. RECONNECTING INDICATOR: Track self socket connection state
  const [isReconnecting, setIsReconnecting] = useState(() => !socket?.connected);

  // 2. PARTNER-LEFT STATE: Track if partner left or disconnected
  const [partnerExitReason, setPartnerExitReason] = useState(null); // null | 'left' | 'disconnected'

  // Monitor self socket connection
  useEffect(() => {
    if (!socket) return;

    const handleDisconnect = () => setIsReconnecting(true);
    const handleConnect = () => setIsReconnecting(false);
    const handleConnectError = () => setIsReconnecting(true);

    socket.on('disconnect', handleDisconnect);
    socket.on('connect', handleConnect);
    socket.on('connect_error', handleConnectError);

    // Initial sync
    setIsReconnecting(!socket.connected);

    // Handle mobile tab backgrounding/wake-up and network change
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && socket && !socket.connected) {
        setIsReconnecting(true);
      }
    };
    const handleOffline = () => setIsReconnecting(true);
    const handleOnline = () => {
      if (!socket.connected) setIsReconnecting(true);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      socket.off('disconnect', handleDisconnect);
      socket.off('connect', handleConnect);
      socket.off('connect_error', handleConnectError);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [socket]);

  // Monitor partner left/disconnect events
  useEffect(() => {
    if (!socket) return;

    const handleGameStarted = ({ gameType: activeGameType }) => {
      console.log('[GameContainer] Game reconnection detected:', activeGameType);
    };

    const handlePartnerLeft = ({ reason } = {}) => {
      console.log('[GameContainer] Partner left event received:', reason);
      setPartnerExitReason(reason || 'left');
    };

    socket.on('game_started', handleGameStarted);
    socket.on('partner_left_game', handlePartnerLeft);

    return () => {
      socket.off('game_started', handleGameStarted);
      socket.off('partner_left_game', handlePartnerLeft);
    };
  }, [socket]);

  // Derive display names and presence from props
  const myPresence = mySlot === 'p1' ? presence?.p1 : presence?.p2;
  const opponentPresence = mySlot === 'p1' ? presence?.p2 : presence?.p1;
  const myName = myPresence?.name || (mySlot === 'p1' ? 'Player 1' : 'Player 2');
  const opponentName = opponentPresence?.name || (mySlot === 'p1' ? 'Player 2' : 'Player 1');

  // Check if opponent is currently marked disconnected in presence
  const isOpponentDisconnected = Boolean(presence && opponentPresence && opponentPresence.connected === false);

  // Auto-dismiss if partner had only disconnected (e.g. network blip) and their connection recovered!
  useEffect(() => {
    if (partnerExitReason === 'disconnected' && opponentPresence?.connected === true) {
      setPartnerExitReason(null);
    }
  }, [partnerExitReason, opponentPresence?.connected]);

  // Determine if partner modal should show
  const showPartnerModal = partnerExitReason === 'left' || partnerExitReason === 'disconnected' || isOpponentDisconnected;

  // Props passed to every game component
  const gameProps = {
    roomCode,
    mySlot,
    clientId,
    myName,
    opponentName,
    socket,
    onExit,
    initialGameState,
  };

  const renderGame = () => {
    switch (gameType) {
      case 'tictactoe': return <TicTacToe {...gameProps} />;
      case 'connect4':  return <Connect4 {...gameProps} />;
      case 'dots_and_boxes': return <DotsAndBoxes {...gameProps} />;
      case 'chess':     return <Chess {...gameProps} />;
      case 'checkers':  return <Checkers {...gameProps} />;
      case 'sudoku':       return <SudokuRace {...gameProps} />;
      case 'mini_sudoku':  return <MiniSudokuRace {...gameProps} />;
      case 'memory':       return <MemoryRace {...gameProps} />;
      case 'sliding_race': return <SlidingPuzzle {...gameProps} mode="race" />;
      case 'sliding_coop': return <SlidingPuzzle {...gameProps} mode="coop" />;
      case 'sliding':      return <SlidingPuzzle {...gameProps} mode="race" />;
      case 'this_or_that': return <ThisOrThat {...gameProps} />;
      case 'bomb_party':   return <BombParty {...gameProps} />;
      case 'battleship':   return <Battleship {...gameProps} />;

      case 'who_knows_better': return <WhoKnowsBetter {...gameProps} />;
      default:
        return (
          <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono items-center justify-center">
            <p className="text-white/70">Unknown game type: {gameType}</p>
            <button
              onClick={onExit}
              className="mt-4 text-sm text-brand-pink hover:text-white transition-colors"
            >
              ← Back to Lobby
            </button>
          </div>
        );
    }
  };

  return (
    <ErrorBoundary onExit={onExit}>
      {/* 1. Reconnecting Indicator — non-blocking floating pill */}
      {isReconnecting && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] pointer-events-none transition-all duration-300">
          <div className="flex items-center gap-2 px-4 py-2 rounded-[8px] bg-yellow border-[3px] border-ink text-ink text-xs font-rubik font-black tracking-wider uppercase shadow-[4px_4px_0_#FC4F49]">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-ink opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-ink"></span>
            </span>
            <span>Reconnecting...</span>
          </div>
        </div>
      )}

      {/* 2. Partner Left / Disconnected Modal */}
      {showPartnerModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-[16px] bg-cream border-[3px] border-ink p-6 text-center shadow-[8px_8px_0_#FC4F49] font-space">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-yellow border-[3px] border-ink shadow-[3px_3px_0_var(--ink)] text-2xl">
              {partnerExitReason === 'left' ? '👋' : '📡'}
            </div>
            <h3 className="text-xl font-rubik font-black uppercase tracking-tight text-ink mb-2">
              {partnerExitReason === 'left' ? 'Partner Left' : 'Partner Disconnected'}
            </h3>
            <p className="text-sm text-ink/80 font-bold mb-6">
              {partnerExitReason === 'left'
                ? `${opponentName} has left the game.`
                : `${opponentName} disconnected. Waiting for them to reconnect, or you can return to the lobby.`}
            </p>
            <button
              onClick={onExit}
              className="w-full py-3 px-4 rounded-xl bg-coral border-[3px] border-ink hover:bg-pink text-ink font-rubik font-black transition-all uppercase tracking-wider shadow-[4px_4px_0_var(--ink)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[5px_5px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            >
              Return to Room Lobby
            </button>
          </div>
        </div>
      )}

      {renderGame()}
      <GameChat roomCode={roomCode} socket={socket} opponentName={opponentName} isDarkTheme={gameType === 'tictactoe'} />
    </ErrorBoundary>
  );
}

