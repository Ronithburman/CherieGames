import React, { useState, useEffect, useRef, useCallback } from 'react';
import Confetti from 'react-confetti';
import { Eye, EyeOff } from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import {
  GRID_SIZE,
  generateSolvableBoard,
  checkSolved,
  calcProgress,
  canMove,
  moveTile,
} from '../../utils/puzzleSolvability';

// ─── Image Discovery via Vite import.meta.glob ──────────────────────────────
// Automatically imports any images dropped into src/assets/puzzle-images/
const imageModules = import.meta.glob(
  '/src/assets/puzzle-images/*.{png,jpg,jpeg,webp,svg}',
  { eager: true, import: 'default' }
);
// Deterministically sort keys so the array order is 100% identical on all clients
const puzzleImageKeys = Object.keys(imageModules).sort();
const puzzleImages = puzzleImageKeys.map(key => imageModules[key]);

/**
 * Resolves an active puzzle image URL using either key/filename or array index.
 */
function resolvePuzzleImageUrl(index, key) {
  if (puzzleImages.length === 0) return null;
  if (key) {
    if (imageModules[key]) return imageModules[key];
    const match = puzzleImageKeys.find(k => k === key || k.endsWith(key) || k.includes(key));
    if (match) return imageModules[match];
  }
  if (typeof index === 'number' && index >= 0) {
    return puzzleImages[index % puzzleImages.length];
  }
  return puzzleImages[0];
}

export default function SlidingPuzzle({
  roomCode,
  mySlot,
  clientId,
  myName,
  opponentName,
  socket,
  onExit,
  mode = 'race', // 'race' | 'coop'
  initialGameState = null,
}) {
  const isRace = mode === 'race';

  // Window dimensions for Confetti
  const [windowDim, setWindowDim] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => setWindowDim({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // UI state
  const [showNumbers, setShowNumbers] = useState(true);

  // Synchronized image index and key
  const [imageIndex, setImageIndex] = useState(() => {
    if (typeof initialGameState?.imageIndex === 'number') {
      return initialGameState.imageIndex;
    }
    return 0;
  });

  const [imageKey, setImageKey] = useState(() => {
    return initialGameState?.imageKey || null;
  });

  // Gameplay state
  const [board, setBoard] = useState(() => {
    // In Co-op, adopt shared board if provided by partner
    if (!isRace && Array.isArray(initialGameState?.board)) {
      return initialGameState.board;
    }
    // In Race mode (or if starter in Co-op), generate verified solvable board
    return generateSolvableBoard(Date.now() + (isRace && mySlot === 'p2' ? 555 : 0));
  });

  const [moves, setMoves] = useState(() => {
    return (!isRace && typeof initialGameState?.moves === 'number') ? initialGameState.moves : 0;
  });
  const [raceProgress, setRaceProgress] = useState({ [clientId]: { percent: 0, moves: 0 } });
  const [winner, setWinner] = useState(null); // 'p1' | 'p2' | 'coop' | null
  const [rematchState, setRematchState] = useState(null); // null | 'requesting' | 'incoming'

  // Timer for Co-op
  const [startTime, setStartTime] = useState(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // If initialGameState was supplied by partner, this client is a receiver (not the starter)
  const hasStartedRef = useRef(Boolean(initialGameState?.imageIndex !== undefined));

  // Active puzzle image source
  const activeImageUrl = resolvePuzzleImageUrl(imageIndex, imageKey);

  // Derive my progress and opponent's progress (Race mode)
  const myProgressData = raceProgress[clientId] || { percent: 0, moves: 0 };
  const opponentClientId = Object.keys(raceProgress).find(id => id !== clientId);
  const opponentProgressData = opponentClientId ? (raceProgress[opponentClientId] || { percent: 0, moves: 0 }) : { percent: 0, moves: 0 };

  // Timer effect for Co-op
  useEffect(() => {
    if (isRace || winner) return;
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [isRace, winner, startTime]);

  // Format elapsed time (MM:SS)
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  // Helper to apply synchronized game state received from partner or server
  const applyRemoteGameState = useCallback((remoteState) => {
    if (!remoteState) return;
    hasStartedRef.current = true;

    if (typeof remoteState.imageIndex === 'number') {
      setImageIndex(remoteState.imageIndex);
    }
    if (remoteState.imageKey) {
      setImageKey(remoteState.imageKey);
    }

    if (!isRace && Array.isArray(remoteState.board)) {
      setBoard(remoteState.board);
      if (typeof remoteState.moves === 'number') {
        setMoves(remoteState.moves);
      }
    }
  }, [isRace]);

  // ─── Socket Synchronization ────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    // Race mode opponent progress update
    const handleRaceProgressUpdate = ({ clientId: updaterId, progress: p }) => {
      setRaceProgress(prev => ({
        ...prev,
        [updaterId]: typeof p === 'number' ? { percent: p, moves: 0 } : p,
      }));
    };

    // Co-op mode shared board update
    const handleGameStateUpdate = ({ move: _m, gameState: newRemoteState }) => {
      if (!isRace && newRemoteState?.board) {
        setBoard(newRemoteState.board);
        setMoves(newRemoteState.moves || 0);
        audioSynth.playFlipSound();

        if (checkSolved(newRemoteState.board)) {
          setWinner('coop');
        }
      }
    };

    // Game end event
    const handleGameEnded = ({ winner: gameWinner }) => {
      setWinner(gameWinner);
    };

    // Handle game_started broadcast from partner
    const handleGameStarted = ({ gameType: startedType, gameState: remoteState }) => {
      const isTarget = (isRace && startedType === 'sliding_race') ||
                       (!isRace && startedType === 'sliding_coop') ||
                       startedType === 'sliding';
      if (isTarget && remoteState) {
        applyRemoteGameState(remoteState);
      }
    };

    // Rematch coordination
    const handleRematchRequested = () => {
      setRematchState(prev => (prev === 'requesting' ? 'requesting' : 'incoming'));
    };

    const handleRematchAccepted = ({ seed }) => {
      const nextImgIdx = Math.abs(seed) % (puzzleImages.length || 1);
      const nextImgKey = puzzleImageKeys[nextImgIdx] || null;

      setImageIndex(nextImgIdx);
      setImageKey(nextImgKey);
      setMoves(0);
      setWinner(null);
      setRematchState(null);
      setStartTime(Date.now());
      setElapsedSeconds(0);

      let coopBoard = null;
      if (isRace) {
        // In race mode, both players get fresh independently shuffled solvable boards
        const myBoard = generateSolvableBoard(seed + (mySlot === 'p1' ? 101 : 202));
        setBoard(myBoard);
        setRaceProgress({ [clientId]: { percent: 0, moves: 0 } });
      } else {
        // In co-op mode, both share the identical starting board
        coopBoard = generateSolvableBoard(seed);
        setBoard(coopBoard);
      }

      // Slot 'p1' emits start_game for rematch to synchronize server state
      if (mySlot === 'p1') {
        socket.emit('start_game', {
          code: roomCode,
          gameType: isRace ? 'sliding_race' : 'sliding_coop',
          initialGameState: {
            imageIndex: nextImgIdx,
            imageKey: nextImgKey,
            imageName: nextImgKey ? nextImgKey.split('/').pop() : null,
            seed,
            board: isRace ? null : coopBoard,
            moves: 0,
            startedBy: clientId,
          },
        });
      }
    };

    socket.on('race_progress_update', handleRaceProgressUpdate);
    socket.on('game_state_update', handleGameStateUpdate);
    socket.on('game_ended', handleGameEnded);
    socket.on('game_started', handleGameStarted);
    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

    // Initial session start: only the creator/starter picks and emits the game setup
    if (!hasStartedRef.current) {
      const seed = Date.now();
      const initialImgIdx = Math.abs(seed) % (puzzleImages.length || 1);
      const initialImgKey = puzzleImageKeys[initialImgIdx] || null;

      setImageIndex(initialImgIdx);
      setImageKey(initialImgKey);

      let initialBoardToSend = null;
      if (!isRace) {
        // Co-op shared board setup: starter generates the single shared board
        const initialCoopBoard = generateSolvableBoard(seed);
        setBoard(initialCoopBoard);
        initialBoardToSend = initialCoopBoard;
      }

      hasStartedRef.current = true;

      socket.emit('start_game', {
        code: roomCode,
        gameType: isRace ? 'sliding_race' : 'sliding_coop',
        initialGameState: {
          imageIndex: initialImgIdx,
          imageKey: initialImgKey,
          imageName: initialImgKey ? initialImgKey.split('/').pop() : null,
          seed,
          board: initialBoardToSend,
          moves: 0,
          startedBy: clientId,
        },
      }, (response) => {
        // If the server tells us a game was already active (e.g. partner entered first), adopt it
        if (response?.ok && response?.alreadyActive && response?.activeGame?.gameState) {
          applyRemoteGameState(response.activeGame.gameState);
        }
      });
    } else {
      // If we joined with initialGameState or re-entered, query active game to ensure latest state
      socket.emit('get_active_game', { code: roomCode }, (response) => {
        if (response?.ok && response?.activeGame?.gameState) {
          const ag = response.activeGame;
          const isTarget = (isRace && ag.gameType === 'sliding_race') ||
                           (!isRace && ag.gameType === 'sliding_coop') ||
                           ag.gameType === 'sliding';
          if (isTarget) {
            applyRemoteGameState(ag.gameState);
          }
        }
      });
    }

    return () => {
      socket.off('race_progress_update', handleRaceProgressUpdate);
      socket.off('game_state_update', handleGameStateUpdate);
      socket.off('game_ended', handleGameEnded);
      socket.off('game_started', handleGameStarted);
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
    };
  }, [socket, roomCode, clientId, mySlot, isRace, applyRemoteGameState]);

  // ─── Tile Slide Action ──────────────────────────────────────────────────────
  const handleTileClick = useCallback((tileIndex) => {
    if (winner) return;

    const blankIndex = board.indexOf(0);
    if (!canMove(tileIndex, blankIndex)) {
      return; // Not an adjacent tile
    }

    const newBoard = moveTile(board, tileIndex);
    if (!newBoard) return;

    const newMoves = moves + 1;
    setBoard(newBoard);
    setMoves(newMoves);
    audioSynth.playPlaceSound();

    const isNowSolved = checkSolved(newBoard);

    if (isRace) {
      // Race mode: update local progress and broadcast to opponent
      const { percent } = calcProgress(newBoard);
      const progressObj = { percent, moves: newMoves };
      setRaceProgress(prev => ({ ...prev, [clientId]: progressObj }));

      socket.emit('race_progress', {
        code: roomCode,
        clientId,
        progress: progressObj,
      });

      if (isNowSolved) {
        setWinner(mySlot);
        audioSynth.playMatchSound();
        socket.emit('end_game', { code: roomCode, winner: mySlot, draw: false });
      }
    } else {
      // Co-op mode: sync board move to partner
      socket.emit('game_move', {
        code: roomCode,
        move: { tileIndex, from: tileIndex, to: blankIndex },
        newGameState: { board: newBoard, moves: newMoves },
      });

      if (isNowSolved) {
        setWinner('coop');
        audioSynth.playMatchSound();
        socket.emit('end_game', { code: roomCode, winner: 'coop', draw: false });
      }
    }
  }, [board, moves, winner, isRace, clientId, mySlot, roomCode, socket]);

  // Keyboard navigation (Arrow keys slide tile into empty space)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (winner) return;
      const blankIndex = board.indexOf(0);
      if (blankIndex === -1) return;

      const blankRow = Math.floor(blankIndex / GRID_SIZE);
      const blankCol = blankIndex % GRID_SIZE;
      let targetIndex = -1;

      if (e.key === 'ArrowUp' && blankRow < GRID_SIZE - 1) {
        // Tile below moves up into blank
        targetIndex = (blankRow + 1) * GRID_SIZE + blankCol;
      } else if (e.key === 'ArrowDown' && blankRow > 0) {
        // Tile above moves down into blank
        targetIndex = (blankRow - 1) * GRID_SIZE + blankCol;
      } else if (e.key === 'ArrowLeft' && blankCol < GRID_SIZE - 1) {
        // Tile right moves left into blank
        targetIndex = blankRow * GRID_SIZE + (blankCol + 1);
      } else if (e.key === 'ArrowRight' && blankCol > 0) {
        // Tile left moves right into blank
        targetIndex = blankRow * GRID_SIZE + (blankCol - 1);
      }

      if (targetIndex !== -1) {
        e.preventDefault();
        handleTileClick(targetIndex);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [board, handleTileClick, winner]);

  // Rematch actions
  const handleRequestRematch = () => {
    setRematchState('requesting');
    socket.emit('request_rematch', { code: roomCode });
  };

  const handleAcceptRematch = () => {
    socket.emit('request_rematch', { code: roomCode });
  };

  // Calculate current percentage for header
  const currentProgress = calcProgress(board);
  const blankIdx = board.indexOf(0);

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none">
      {/* Confetti celebration */}
      {((isRace && winner === mySlot) || (!isRace && winner === 'coop')) && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={400}
            gravity={0.15}
          />
        </div>
      )}

      {/* Header */}
      <header className="bg-dark-panel border-b border-white/10 px-4 py-3">
        <div className="flex items-center justify-between max-w-xl mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-lg">🧩</span>
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider">
                Sliding Puzzle <span className="text-xs text-brand-pink font-normal font-sans">({isRace ? 'Race' : 'Co-op'})</span>
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Number hint toggle */}
            <button
              onClick={() => setShowNumbers(prev => !prev)}
              title={showNumbers ? 'Hide tile numbers' : 'Show tile numbers'}
              className="flex items-center gap-1.5 rounded px-2.5 py-1 text-xs border border-white/15 bg-dark-base/60 hover:border-white/30 text-white/70 transition-colors"
            >
              {showNumbers ? <EyeOff size={13} /> : <Eye size={13} />}
              <span className="hidden xs:inline">{showNumbers ? 'Hide #' : 'Show #'}</span>
            </button>

            <button
              onClick={onExit}
              className="text-xs text-white/60 hover:text-white transition-colors"
            >
              ← Lobby
            </button>
          </div>
        </div>
      </header>

      {/* Score / Status bar */}
      <div className="bg-dark-panel/80 border-b border-white/10 px-4 py-2.5">
        <div className="max-w-xl mx-auto">
          {isRace ? (
            /* Race Mode Header */
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs mb-1 gap-1">
                  <span className="text-brand-pink font-semibold truncate">You ({myName})</span>
                  <span className="text-white/80 shrink-0 font-medium">{myProgressData.percent}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-brand-pink transition-all duration-300"
                    style={{ width: `${myProgressData.percent}%` }}
                  />
                </div>
              </div>

              <div className="h-6 w-px bg-white/10 shrink-0" />

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs mb-1 gap-1">
                  <span className="text-dark-accent font-semibold truncate">{opponentName}</span>
                  <span className="text-white/80 shrink-0 font-medium">{opponentProgressData.percent}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-dark-accent transition-all duration-300"
                    style={{ width: `${opponentProgressData.percent}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Co-op Mode Header */
            <div className="flex items-center justify-between text-xs px-1">
              <div className="flex items-center gap-2">
                <span className="text-white/50 uppercase">Time:</span>
                <span className="font-semibold text-white/90">{formatTime(elapsedSeconds)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white/50 uppercase">Solved:</span>
                <span className="font-semibold text-brand-pink">{currentProgress.percent}%</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Winner Banner / Rematch Controls */}
      {winner && (
        <div className="bg-dark-panel border-b border-white/10 px-4 py-4 text-center animate-in fade-in">
          {isRace ? (
            <h3
              className="font-spicy text-3xl mb-3"
              style={{ color: winner === mySlot ? '#D6F24C' : '#CF005A' }}
            >
              {winner === mySlot ? '🏆 You Solved It First!' : `Partner Won (${opponentName})`}
            </h3>
          ) : (
            <div className="mb-3">
              <h3 className="font-spicy text-3xl text-dark-accent mb-1">
                🎉 Puzzle Solved Together!
              </h3>
              <p className="text-xs text-white/70">
                Completed in <span className="font-bold text-white">{moves} moves</span> and <span className="font-bold text-white">{formatTime(elapsedSeconds)}</span>
              </p>
            </div>
          )}

          {rematchState === null && (
            <button
              onClick={handleRequestRematch}
              className="rounded-lg bg-brand-pink px-6 py-2 text-sm font-semibold uppercase tracking-wide text-white transition-all hover:opacity-90 shadow-md"
            >
              Play Again
            </button>
          )}

          {rematchState === 'requesting' && (
            <p className="text-sm text-white/60 animate-pulse">
              ⏳ Waiting for partner to accept...
            </p>
          )}

          {rematchState === 'incoming' && (
            <div className="flex flex-col items-center gap-3">
              <p className="text-sm font-semibold text-dark-accent">
                Partner wants to play again!
              </p>
              <button
                onClick={handleAcceptRematch}
                className="rounded-lg px-6 py-2 text-sm font-semibold uppercase tracking-wide text-dark-base transition-all hover:opacity-90 shadow-md"
                style={{ backgroundColor: '#D6F24C' }}
              >
                Accept ✓ Play Again
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Puzzle Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        {/* Puzzle Board Container (Mobile first: min(85vw, 360px)) */}
        <div className="w-full max-w-[340px] sm:max-w-[380px] aspect-square rounded-2xl bg-[#1a1715] p-2.5 sm:p-3 border border-white/15 shadow-2xl relative">
          <div className="grid grid-cols-4 grid-rows-4 gap-1.5 sm:gap-2 w-full h-full">
            {board.map((tileValue, currentIndex) => {
              if (tileValue === 0) {
                // Empty blank tile space
                return (
                  <div
                    key="blank"
                    className="w-full h-full rounded-lg bg-black/40 border border-dashed border-white/10 shadow-inner flex items-center justify-center"
                  >
                    <span className="text-[10px] text-white/15 font-mono">empty</span>
                  </div>
                );
              }

              // Original row and col for this tile (1-indexed value 1..15)
              const originalIndex = tileValue - 1; // 0..14
              const origRow = Math.floor(originalIndex / GRID_SIZE);
              const origCol = originalIndex % GRID_SIZE;

              // Check if movable
              const isMovable = canMove(currentIndex, blankIdx);
              const isPlacedCorrectly = tileValue === currentIndex + 1;

              // CSS Background coordinates for slicing the source image
              // Column: 0 -> 0%, 1 -> 33.333%, 2 -> 66.667%, 3 -> 100%
              const bgPosX = (origCol / (GRID_SIZE - 1)) * 100;
              const bgPosY = (origRow / (GRID_SIZE - 1)) * 100;

              return (
                <button
                  key={tileValue}
                  onClick={() => handleTileClick(currentIndex)}
                  disabled={!isMovable || !!winner}
                  className={`relative w-full h-full rounded-lg overflow-hidden transition-all duration-150 active:scale-95 touch-manipulation select-none border ${
                    isMovable
                      ? 'cursor-pointer border-brand-pink/50 hover:border-brand-pink hover:shadow-md hover:brightness-105'
                      : 'cursor-default border-white/10 opacity-95'
                  }`}
                  style={{
                    backgroundImage: activeImageUrl ? `url(${activeImageUrl})` : undefined,
                    backgroundSize: '400% 400%',
                    backgroundPosition: `${bgPosX}% ${bgPosY}%`,
                    backgroundColor: activeImageUrl ? '#222' : '#2d2530',
                  }}
                >
                  {/* Subtle number pill for orientation/accessibility */}
                  {showNumbers && (
                    <div
                      className={`absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-bold shadow-sm backdrop-blur-md ${
                        isPlacedCorrectly
                          ? 'bg-dark-accent/90 text-dark-base'
                          : 'bg-black/70 text-white/90 border border-white/20'
                      }`}
                    >
                      {tileValue}
                    </div>
                  )}

                  {/* Movable indicator dot on hover/touch */}
                  {isMovable && !winner && (
                    <div className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-brand-pink/80 animate-ping" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick controls / help under the board */}
        <div className="mt-4 flex items-center justify-between max-w-[340px] sm:max-w-[380px] w-full text-xs text-white/50">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-dark-accent" />
            <span>Blue badge = correct position</span>
          </div>

          <div className="text-[11px] text-white/40">
            Tap or use arrow keys
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="flex h-11 items-center justify-center bg-dark-panel border-t border-white/10 text-xs text-white/40">
        {isRace
          ? 'Race mode: Slide tiles to solve your puzzle before your partner!'
          : 'Co-op mode: Work together on the same board in real-time!'}
      </footer>
    </div>
  );
}
