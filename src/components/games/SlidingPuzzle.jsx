import React, { useState, useEffect, useRef, useCallback } from 'react';
import LeaveButton from '../ui/LeaveButton';
import { Eye, EyeOff } from 'lucide-react';
import GameOverlay from '../ui/GameOverlay';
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

  // UI state
  const [showNumbers, setShowNumbers] = useState(true);
  const [showInfo, setShowInfo] = useState(false);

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
    <div className="flex min-h-dvh flex-col bg-[#A78BFA] bg-[linear-gradient(to_right,#00000015_1px,transparent_1px),linear-gradient(to_bottom,#00000015_1px,transparent_1px)] bg-[size:40px_40px] text-ink font-rubik select-none relative overflow-hidden">
      
      {/* GameOverlay handles Confetti and Winner Modal */}
      <GameOverlay 
        winner={winner}
        mySlot={mySlot}
        myName={myName}
        opponentName={opponentName}
        isDraw={false}
        rematchState={rematchState}
        onRequestRematch={handleRequestRematch}
        onAcceptRematch={handleAcceptRematch}
        onExit={onExit}
      />

      {/* Header */}
      <header className="flex justify-between items-center px-4 sm:px-6 relative z-10 shrink-0 w-full pt-4 pb-2 mx-auto max-w-xl">
        <h2 className="font-black uppercase text-xl sm:text-2xl tracking-tight text-ink drop-shadow-sm flex items-center gap-2">
          🧩 Sliding <span className="hidden xs:inline">Puzzle</span> 
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest px-2 py-1 rounded-sm bg-ink text-cream -translate-y-1">
            {isRace ? 'Race' : 'Co-op'}
          </span>
        </h2>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setShowNumbers(prev => !prev)}
            title={showNumbers ? 'Hide tile numbers' : 'Show tile numbers'}
            className="flex items-center justify-center rounded-xl px-3 py-2 bg-yellow border-[3px] border-ink text-ink shadow-[3px_3px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] hover:brightness-110 transition-all font-black text-xs uppercase"
          >
            {showNumbers ? <EyeOff size={16} className="mr-1" /> : <Eye size={16} className="mr-1" />}
            <span className="hidden xs:inline">{showNumbers ? 'Hide #' : 'Show #'}</span>
          </button>

          <LeaveButton onClick={onExit} />
        </div>
      </header>

      {/* Main Container for vertical centering */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 z-10 w-full relative pb-10 gap-8 sm:gap-12">
        {/* Score / Status bar */}
        <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center">
          {isRace ? (
            /* Race Mode Header */
            <div className="w-full flex items-center justify-between gap-4 bg-cream border-[4px] border-ink p-3 rounded-xl shadow-[4px_4px_0_var(--ink)]">
              {/* My Progress */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs sm:text-sm font-black uppercase tracking-tight mb-1">
                  <span className="truncate pr-2">You ({myName})</span>
                  <span className="shrink-0">{myProgressData.percent}%</span>
                </div>
                <div className="h-4 w-full rounded-full bg-ink overflow-hidden border-2 border-ink">
                  <div
                    className="h-full bg-yellow transition-all duration-300"
                    style={{ width: `${myProgressData.percent}%` }}
                  />
                </div>
              </div>

              <div className="font-black text-ink text-xl">VS</div>

              {/* Opponent Progress */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs sm:text-sm font-black uppercase tracking-tight mb-1">
                  <span className="truncate pr-2">{opponentName}</span>
                  <span className="shrink-0">{opponentProgressData.percent}%</span>
                </div>
                <div className="h-4 w-full rounded-full bg-ink overflow-hidden border-2 border-ink">
                  <div
                    className="h-full bg-coral transition-all duration-300"
                    style={{ width: `${opponentProgressData.percent}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Co-op Mode Header */
            <div className="inline-flex bg-yellow border-[4px] border-ink shadow-[4px_4px_0_var(--ink)] rounded-xl px-4 sm:px-6 py-2 sm:py-3 -rotate-1 items-center justify-center gap-6">
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-ink/70">Time</span>
                <span className="font-black text-xl sm:text-2xl text-ink leading-none">{formatTime(elapsedSeconds)}</span>
              </div>
              <div className="w-1 h-8 bg-ink rounded-full" />
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold uppercase tracking-widest text-ink/70">Solved</span>
                <span className="font-black text-xl sm:text-2xl text-ink leading-none">{currentProgress.percent}%</span>
              </div>
            </div>
          )}
        </div>

        {/* Puzzle Board Container */}
        <div className="w-full max-w-[340px] sm:max-w-[420px] aspect-square rounded-2xl bg-cream p-3 sm:p-4 border-[6px] sm:border-[8px] border-ink shadow-[8px_8px_0_var(--ink)] sm:shadow-[16px_16px_0_var(--ink)] relative">
          <div className="grid grid-cols-4 grid-rows-4 gap-1.5 sm:gap-2 w-full h-full">
            {board.map((tileValue, currentIndex) => {
              if (tileValue === 0) {
                // Empty blank tile space
                return (
                  <div
                    key="blank"
                    className="w-full h-full rounded-xl border-[3px] border-dashed border-ink/30 bg-transparent flex items-center justify-center"
                  >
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
              const bgPosX = (origCol / (GRID_SIZE - 1)) * 100;
              const bgPosY = (origRow / (GRID_SIZE - 1)) * 100;

              return (
                <button
                  key={tileValue}
                  onClick={() => handleTileClick(currentIndex)}
                  disabled={!isMovable || !!winner}
                  className={`relative w-full h-full rounded-xl overflow-hidden transition-all duration-200 touch-manipulation select-none border-[3px] border-ink ${
                    isMovable
                      ? 'cursor-pointer hover:shadow-[4px_4px_0_var(--ink)] hover:-translate-y-[2px] hover:-translate-x-[2px] hover:brightness-110'
                      : 'cursor-default opacity-100 shadow-[2px_2px_0_var(--ink)]'
                  }`}
                  style={{
                    backgroundImage: activeImageUrl ? `url(${activeImageUrl})` : undefined,
                    backgroundSize: '400% 400%',
                    backgroundPosition: `${bgPosX}% ${bgPosY}%`,
                    backgroundColor: activeImageUrl ? '#222' : 'var(--coral)',
                  }}
                >
                  {/* Subtle number pill for orientation/accessibility */}
                  {showNumbers && (
                    <div
                      className={`absolute top-1 left-1 px-1.5 py-0.5 rounded shadow-[2px_2px_0_var(--ink)] border-2 border-ink text-[10px] sm:text-xs font-black uppercase ${
                        isPlacedCorrectly
                          ? 'bg-yellow text-ink'
                          : 'bg-cream text-ink'
                      }`}
                    >
                      {tileValue}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

      </main>

      {/* Decorative Neo-Brutalist Sticker */}
      <div className="absolute bottom-6 right-6 md:bottom-12 md:right-12 pointer-events-none rotate-12 z-0 hidden sm:block">
        <div className="bg-coral border-[3px] border-ink shadow-[4px_4px_0_var(--ink)] px-4 py-2 font-black text-ink uppercase tracking-tight text-sm">
          {isRace ? 'Go Fast!' : 'Teamwork!'}
        </div>
      </div>
      {/* Info Button - Bottom Left */}
      <button
        onClick={() => setShowInfo(true)}
        className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-yellow border-[3px] border-ink flex items-center justify-center shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer"
        aria-label="How to play"
      >
        <span className="font-black text-2xl text-ink">?</span>
      </button>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4">
          <div className="bg-cream border-[4px] border-ink p-6 rounded-xl shadow-[8px_8px_0_var(--ink)] max-w-sm w-full relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-coral shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
              aria-label="Close"
            >
              X
            </button>
            <h3 className="font-black text-xl uppercase mb-3 text-ink">How to Play</h3>
            <p className="text-sm font-medium text-ink/80 leading-relaxed">
              {isRace 
                ? 'Slide the tiles to solve the puzzle before your partner. The missing tile is the key!' 
                : 'Work together to slide the tiles and solve the puzzle. You share the same board!'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
