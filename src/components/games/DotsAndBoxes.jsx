import React, { useState, useEffect, useMemo } from 'react';
import Confetti from 'react-confetti';
import { Heart, Sparkles, Trophy, RotateCcw } from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import './DotsAndBoxes.css';

const GRID_SIZE = 5; // 5x5 boxes
const DOTS_COUNT = 6; // 6x6 dots
const SVG_SIZE = 500;
const PADDING = 40;
const STEP = (SVG_SIZE - PADDING * 2) / GRID_SIZE; // 84px per cell

const createEmptyBoard = () => ({
  hEdges: Array(6).fill(null).map(() => Array(5).fill(null)),
  vEdges: Array(5).fill(null).map(() => Array(6).fill(null)),
  boxes: Array(5).fill(null).map(() => Array(5).fill(null)),
});

export default function DotsAndBoxes({
  roomCode,
  mySlot,
  myName,
  opponentName,
  socket,
  onExit,
  initialGameState,
}) {
  const [hEdges, setHEdges] = useState(() => initialGameState?.hEdges || createEmptyBoard().hEdges);
  const [vEdges, setVEdges] = useState(() => initialGameState?.vEdges || createEmptyBoard().vEdges);
  const [boxes, setBoxes] = useState(() => initialGameState?.boxes || createEmptyBoard().boxes);
  const [currentTurn, setCurrentTurn] = useState(() => initialGameState?.currentTurn || 'p1');
  const [lastMove, setLastMove] = useState(() => initialGameState?.lastMove || null);
  const [lastCompletedCount, setLastCompletedCount] = useState(0);

  const [winner, setWinner] = useState(null);
  const [isDraw, setIsDraw] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [rematchState, setRematchState] = useState(null); // null | 'requesting' | 'incoming'
  const [hoveredEdge, setHoveredEdge] = useState(null); // { type: 'h'|'v', r, c } | null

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

  const isMyTurn = currentTurn === mySlot;
  const isGameOver = Boolean(winner || isDraw);

  // Scores derived from board
  const scores = useMemo(() => {
    let p1 = 0;
    let p2 = 0;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (boxes[r]?.[c] === 'p1') p1++;
        if (boxes[r]?.[c] === 'p2') p2++;
      }
    }
    return { p1, p2, total: p1 + p2 };
  }, [boxes]);

  // Coordinate helpers
  const getDotX = (c) => PADDING + c * STEP;
  const getDotY = (r) => PADDING + r * STEP;

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleGameStateUpdate = ({ move, gameState }) => {
      if (gameState) {
        setHEdges(gameState.hEdges);
        setVEdges(gameState.vEdges);
        setBoxes(gameState.boxes);
        setCurrentTurn(gameState.currentTurn);
        setLastMove(gameState.lastMove || move || null);
        if (gameState.lastCompletedCount !== undefined) {
          setLastCompletedCount(gameState.lastCompletedCount);
        }
      }
    };

    const handleGameEnded = ({ winner: gameWinner, draw }) => {
      if (draw) {
        setIsDraw(true);
      } else {
        setWinner(gameWinner);
      }
    };

    const handleRematchRequested = () => {
      setRematchState((prev) => (prev === 'requesting' ? 'requesting' : 'incoming'));
    };

    const handleRematchAccepted = () => {
      const empty = createEmptyBoard();
      setHEdges(empty.hEdges);
      setVEdges(empty.vEdges);
      setBoxes(empty.boxes);
      setCurrentTurn('p1');
      setLastMove(null);
      setLastCompletedCount(0);
      setWinner(null);
      setIsDraw(false);
      setGameStarted(false);
      setRematchState(null);
    };

    socket.on('game_state_update', handleGameStateUpdate);
    socket.on('game_ended', handleGameEnded);
    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

    if (!gameStarted) {
      const empty = createEmptyBoard();
      socket.emit('start_game', {
        code: roomCode,
        gameType: 'dots_and_boxes',
        initialGameState: {
          hEdges: empty.hEdges,
          vEdges: empty.vEdges,
          boxes: empty.boxes,
          currentTurn: 'p1',
          lastMove: null,
          lastCompletedCount: 0,
        },
      });
      setGameStarted(true);
    }

    return () => {
      socket.off('game_state_update', handleGameStateUpdate);
      socket.off('game_ended', handleGameEnded);
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
    };
  }, [socket, roomCode, gameStarted]);

  // Check which boxes are newly completed by an edge move
  const checkNewlyCompletedBoxes = (candidateHEdges, candidateVEdges, currentBoxes, type, r, c) => {
    const newlyCompleted = [];

    if (type === 'h') {
      // Check box above (r - 1, c)
      if (r > 0 && currentBoxes[r - 1][c] === null) {
        const top = candidateHEdges[r - 1][c];
        const bottom = candidateHEdges[r][c];
        const left = candidateVEdges[r - 1][c];
        const right = candidateVEdges[r - 1][c + 1];
        if (top !== null && bottom !== null && left !== null && right !== null) {
          newlyCompleted.push({ r: r - 1, c });
        }
      }
      // Check box below (r, c)
      if (r < GRID_SIZE && currentBoxes[r][c] === null) {
        const top = candidateHEdges[r][c];
        const bottom = candidateHEdges[r + 1][c];
        const left = candidateVEdges[r][c];
        const right = candidateVEdges[r][c + 1];
        if (top !== null && bottom !== null && left !== null && right !== null) {
          newlyCompleted.push({ r, c });
        }
      }
    } else {
      // Vertical edge: check box left (r, c - 1)
      if (c > 0 && currentBoxes[r][c - 1] === null) {
        const top = candidateHEdges[r][c - 1];
        const bottom = candidateHEdges[r + 1][c - 1];
        const left = candidateVEdges[r][c - 1];
        const right = candidateVEdges[r][c];
        if (top !== null && bottom !== null && left !== null && right !== null) {
          newlyCompleted.push({ r, c: c - 1 });
        }
      }
      // Check box right (r, c)
      if (c < GRID_SIZE && currentBoxes[r][c] === null) {
        const top = candidateHEdges[r][c];
        const bottom = candidateHEdges[r + 1][c];
        const left = candidateVEdges[r][c];
        const right = candidateVEdges[r][c + 1];
        if (top !== null && bottom !== null && left !== null && right !== null) {
          newlyCompleted.push({ r, c });
        }
      }
    }

    return newlyCompleted;
  };

  const handleEdgeClick = (type, r, c) => {
    if (!isMyTurn || isGameOver) return;

    // Verify edge is not already drawn
    if (type === 'h' && hEdges[r][c] !== null) return;
    if (type === 'v' && vEdges[r][c] !== null) return;

    // Clone board state
    const newHEdges = hEdges.map((row) => [...row]);
    const newVEdges = vEdges.map((row) => [...row]);
    const newBoxes = boxes.map((row) => [...row]);

    // Apply move
    if (type === 'h') {
      newHEdges[r][c] = mySlot;
    } else {
      newVEdges[r][c] = mySlot;
    }

    // Check for newly completed boxes
    const completed = checkNewlyCompletedBoxes(newHEdges, newVEdges, newBoxes, type, r, c);
    const completedCount = completed.length;

    completed.forEach(({ r: br, c: bc }) => {
      newBoxes[br][bc] = mySlot;
    });

    // Turn rule: If 1 or 2 boxes completed, keep the turn! Otherwise switch.
    let nextTurn = currentTurn;
    if (completedCount > 0) {
      audioSynth.playFlipSound();
      nextTurn = currentTurn; // Extra turn!
    } else {
      audioSynth.playPlaceSound();
      nextTurn = currentTurn === 'p1' ? 'p2' : 'p1';
    }

    // Update local state immediately
    setHEdges(newHEdges);
    setVEdges(newVEdges);
    setBoxes(newBoxes);
    setCurrentTurn(nextTurn);
    setLastMove({ type, r, c, player: mySlot });
    setLastCompletedCount(completedCount);

    const movePayload = {
      type,
      r,
      c,
      player: mySlot,
      completedCount,
    };

    const newGameState = {
      hEdges: newHEdges,
      vEdges: newVEdges,
      boxes: newBoxes,
      currentTurn: nextTurn,
      lastMove: { type, r, c, player: mySlot },
      lastCompletedCount: completedCount,
    };

    socket.emit('game_move', {
      code: roomCode,
      move: movePayload,
      newGameState,
    });

    // Check if game is over (all 25 boxes completed)
    let totalBoxesClaimed = 0;
    let p1WinsCount = 0;
    let p2WinsCount = 0;
    for (let br = 0; br < GRID_SIZE; br++) {
      for (let bc = 0; bc < GRID_SIZE; bc++) {
        if (newBoxes[br][bc] === 'p1') {
          totalBoxesClaimed++;
          p1WinsCount++;
        } else if (newBoxes[br][bc] === 'p2') {
          totalBoxesClaimed++;
          p2WinsCount++;
        }
      }
    }

    if (totalBoxesClaimed === GRID_SIZE * GRID_SIZE) {
      const isDrawGame = p1WinsCount === p2WinsCount;
      const winnerSlot = isDrawGame ? null : p1WinsCount > p2WinsCount ? 'p1' : 'p2';

      if (isDrawGame) {
        setIsDraw(true);
        socket.emit('end_game', { code: roomCode, winner: null, draw: true });
      } else {
        setWinner(winnerSlot);
        socket.emit('end_game', { code: roomCode, winner: winnerSlot, draw: false });
      }
    }
  };

  const handleRequestRematch = () => {
    setRematchState('requesting');
    socket.emit('request_rematch', { code: roomCode });
  };

  const handleAcceptRematch = () => {
    socket.emit('request_rematch', { code: roomCode });
  };

  const myPlayerColor = mySlot === 'p1' ? '#CF005A' : '#38BDF8';
  const opponentColor = mySlot === 'p1' ? '#38BDF8' : '#CF005A';
  const p1Color = '#CF005A';
  const p2Color = '#38BDF8';

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none">
      {/* Confetti on winning */}
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={350}
            gravity={0.18}
          />
        </div>
      )}

      {/* Header */}
      <header className="bg-dark-panel border-b border-white/10 px-4 py-3 shrink-0">
        <div className="flex items-center justify-between max-w-xl mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-base">◻️</span>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Dots &amp; Boxes</h2>
            <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/10 text-white/60">
              5x5
            </span>
          </div>
          <button
            onClick={onExit}
            className="text-xs text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            ← Back to Lobby
          </button>
        </div>
      </header>

      {/* Main Game Screen */}
      <main className="flex-1 flex flex-col items-center justify-between px-3 py-4 max-w-xl w-full mx-auto">
        {/* Score & Turn Panel */}
        <section className="w-full flex flex-col items-center gap-3">
          {/* Players Score Cards */}
          <div className="grid grid-cols-2 gap-3 w-full max-w-[420px]">
            {/* Player 1 Card */}
            <div
              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                currentTurn === 'p1' && !isGameOver
                  ? 'border-brand-pink bg-brand-pink/10 shadow-[0_0_12px_rgba(207,0,90,0.25)]'
                  : 'border-white/10 bg-dark-panel'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: p1Color }}
                >
                  <Heart size={9} className="text-white fill-white" />
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold truncate text-white">
                    {mySlot === 'p1' ? `${myName} (You)` : opponentName}
                  </p>
                  <p className="text-[10px] text-white/40 uppercase">P1 • Pink</p>
                </div>
              </div>
              <div className="text-xl font-bold font-mono pl-2 shrink-0" style={{ color: p1Color }}>
                {scores.p1}
              </div>
            </div>

            {/* Player 2 Card */}
            <div
              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                currentTurn === 'p2' && !isGameOver
                  ? 'border-brand-blue bg-brand-blue/10 shadow-[0_0_12px_rgba(162,171,115,0.25)]'
                  : 'border-white/10 bg-dark-panel'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: p2Color }}
                >
                  <Heart size={9} className="text-white fill-white" />
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold truncate text-white">
                    {mySlot === 'p2' ? `${myName} (You)` : opponentName}
                  </p>
                  <p className="text-[10px] text-white/40 uppercase">P2 • Blue</p>
                </div>
              </div>
              <div className="text-xl font-bold font-mono pl-2 shrink-0" style={{ color: p2Color }}>
                {scores.p2}
              </div>
            </div>
          </div>

          {/* Turn & Status Message */}
          <div className="min-h-[44px] flex flex-col items-center justify-center text-center">
            {isGameOver ? (
              <div className="flex flex-col items-center animate-in fade-in">
                <h3
                  className="font-spicy text-3xl font-bold tracking-wide"
                  style={{
                    color: isDraw ? '#EFE7DB' : winner === mySlot ? '#D6F24C' : '#CF005A',
                  }}
                >
                  {isDraw ? 'Game Tied!' : winner === mySlot ? 'You Won! 🎉' : `${opponentName} Won!`}
                </h3>
                <p className="text-xs text-white/60">
                  {isDraw
                    ? `Equal boxes claimed (${scores.p1} - ${scores.p2})`
                    : `${winner === mySlot ? myName : opponentName} claimed ${
                        winner === 'p1' ? scores.p1 : scores.p2
                      } boxes!`}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      isMyTurn ? 'bg-dark-accent animate-ping' : 'bg-white/30'
                    }`}
                  />
                  <p className="text-xs uppercase tracking-wider font-semibold text-white/80">
                    {isMyTurn ? 'Your Turn' : `${opponentName}'s Turn`}
                  </p>
                </div>

                {/* Extra turn indicator */}
                {lastCompletedCount > 0 && (
                  <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-dark-accent/20 border border-dark-accent/40 text-dark-accent text-[11px] font-semibold extra-turn-anim">
                    <Sparkles size={12} />
                    <span>
                      {isMyTurn
                        ? `Extra turn! You completed ${lastCompletedCount} box${lastCompletedCount > 1 ? 'es' : ''}!`
                        : `${opponentName} completed a box & gets an extra turn!`}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Board Container */}
        <div className="w-full flex items-center justify-center my-auto py-2">
          <div className="relative w-full max-w-[390px] aspect-square rounded-2xl bg-[#1c1917] p-2 sm:p-3 border-2 border-white/10 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.6)]">
            <svg
              viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
              className="w-full h-full touch-none select-none overflow-visible"
            >
              {/* Background grid helper lines (subtle dotted guides) */}
              {Array.from({ length: GRID_SIZE }).map((_, r) =>
                Array.from({ length: GRID_SIZE }).map((_, c) => {
                  const x = getDotX(c);
                  const y = getDotY(r);
                  return (
                    <rect
                      key={`bg-cell-${r}-${c}`}
                      x={x}
                      y={y}
                      width={STEP}
                      height={STEP}
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.03)"
                      strokeWidth={1}
                      strokeDasharray="2 4"
                    />
                  );
                })
              )}

              {/* Box Claims (Under lines & dots) */}
              {boxes.map((row, r) =>
                row.map((boxOwner, c) => {
                  if (!boxOwner) return null;
                  const x = getDotX(c);
                  const y = getDotY(r);
                  const isP1 = boxOwner === 'p1';
                  const fillColor = isP1 ? p1Color : p2Color;

                  return (
                    <g key={`box-${r}-${c}`} className="heart-pop">
                      {/* Box Background Tint */}
                      <rect
                        x={x + 3}
                        y={y + 3}
                        width={STEP - 6}
                        height={STEP - 6}
                        rx={8}
                        fill={isP1 ? 'rgba(207, 0, 90, 0.18)' : 'rgba(162, 171, 115, 0.18)'}
                      />
                      {/* Heart Icon centered in box */}
                      <g
                        transform={`translate(${x + STEP / 2}, ${y + STEP / 2})`}
                        style={{ filter: `drop-shadow(0 2px 4px rgba(0, 0, 0, 0.4))` }}
                      >
                        <path
                          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                          fill={fillColor}
                          transform="translate(-16, -15) scale(1.35)"
                        />
                      </g>
                    </g>
                  );
                })
              )}

              {/* Horizontal Edges */}
              {hEdges.map((row, r) =>
                row.map((edgeOwner, c) => {
                  const x1 = getDotX(c);
                  const x2 = getDotX(c + 1);
                  const y = getDotY(r);
                  const isDrawn = edgeOwner !== null;
                  const isLast =
                    lastMove && lastMove.type === 'h' && lastMove.r === r && lastMove.c === c;
                  const isHovered =
                    hoveredEdge && hoveredEdge.type === 'h' && hoveredEdge.r === r && hoveredEdge.c === c;

                  const strokeColor = isDrawn
                    ? edgeOwner === 'p1'
                      ? p1Color
                      : p2Color
                    : isHovered && isMyTurn && !isGameOver
                    ? mySlot === 'p1'
                      ? 'rgba(207, 0, 90, 0.5)'
                      : 'rgba(162, 171, 115, 0.5)'
                    : 'rgba(255, 255, 255, 0.08)';

                  return (
                    <g key={`hedge-${r}-${c}`}>
                      {/* Visual Line */}
                      <line
                        x1={x1}
                        y1={y}
                        x2={x2}
                        y2={y}
                        stroke={strokeColor}
                        strokeWidth={isDrawn ? 5.5 : isHovered ? 4 : 2}
                        strokeLinecap="round"
                        strokeDasharray={isDrawn ? undefined : '2 5'}
                        className={isLast ? 'last-move-line' : ''}
                      />

                      {/* Generous Invisible Touch Target (34px tall hit area) */}
                      {!isDrawn && !isGameOver && (
                        <line
                          x1={x1}
                          y1={y}
                          x2={x2}
                          y2={y}
                          stroke="transparent"
                          strokeWidth={34}
                          strokeLinecap="round"
                          className={isMyTurn ? 'cursor-pointer' : 'cursor-default'}
                          onMouseEnter={() => setHoveredEdge({ type: 'h', r, c })}
                          onMouseLeave={() => setHoveredEdge(null)}
                          onClick={() => handleEdgeClick('h', r, c)}
                        />
                      )}
                    </g>
                  );
                })
              )}

              {/* Vertical Edges */}
              {vEdges.map((row, r) =>
                row.map((edgeOwner, c) => {
                  const x = getDotX(c);
                  const y1 = getDotY(r);
                  const y2 = getDotY(r + 1);
                  const isDrawn = edgeOwner !== null;
                  const isLast =
                    lastMove && lastMove.type === 'v' && lastMove.r === r && lastMove.c === c;
                  const isHovered =
                    hoveredEdge && hoveredEdge.type === 'v' && hoveredEdge.r === r && hoveredEdge.c === c;

                  const strokeColor = isDrawn
                    ? edgeOwner === 'p1'
                      ? p1Color
                      : p2Color
                    : isHovered && isMyTurn && !isGameOver
                    ? mySlot === 'p1'
                      ? 'rgba(207, 0, 90, 0.5)'
                      : 'rgba(162, 171, 115, 0.5)'
                    : 'rgba(255, 255, 255, 0.08)';

                  return (
                    <g key={`vedge-${r}-${c}`}>
                      {/* Visual Line */}
                      <line
                        x1={x}
                        y1={y1}
                        x2={x}
                        y2={y2}
                        stroke={strokeColor}
                        strokeWidth={isDrawn ? 5.5 : isHovered ? 4 : 2}
                        strokeLinecap="round"
                        strokeDasharray={isDrawn ? undefined : '2 5'}
                        className={isLast ? 'last-move-line' : ''}
                      />

                      {/* Generous Invisible Touch Target (34px wide hit area) */}
                      {!isDrawn && !isGameOver && (
                        <line
                          x1={x}
                          y1={y1}
                          x2={x}
                          y2={y2}
                          stroke="transparent"
                          strokeWidth={34}
                          strokeLinecap="round"
                          className={isMyTurn ? 'cursor-pointer' : 'cursor-default'}
                          onMouseEnter={() => setHoveredEdge({ type: 'v', r, c })}
                          onMouseLeave={() => setHoveredEdge(null)}
                          onClick={() => handleEdgeClick('v', r, c)}
                        />
                      )}
                    </g>
                  );
                })
              )}

              {/* Dots on top of lines (6x6) */}
              {Array.from({ length: DOTS_COUNT }).map((_, r) =>
                Array.from({ length: DOTS_COUNT }).map((_, c) => {
                  const x = getDotX(c);
                  const y = getDotY(r);
                  return (
                    <g key={`dot-${r}-${c}`}>
                      <circle
                        cx={x}
                        cy={y}
                        r={5.5}
                        fill="#EFE7DB"
                        stroke="#141210"
                        strokeWidth={2}
                      />
                      <circle cx={x} cy={y} r={1.5} fill="#141210" opacity={0.4} />
                    </g>
                  );
                })
              )}
            </svg>
          </div>
        </div>

        {/* Rematch Controls & Footer Instructions */}
        <section className="w-full flex flex-col items-center gap-3 pt-2">
          {isGameOver ? (
            <div className="flex flex-col items-center gap-2.5 w-full max-w-xs animate-in fade-in">
              {rematchState === null && (
                <button
                  onClick={handleRequestRematch}
                  className="w-full py-3 px-4 rounded-xl bg-brand-pink hover:bg-brand-pink/90 text-white font-semibold text-xs uppercase tracking-wider transition-all shadow-[3px_3px_0px_0px_rgba(0,0,0,0.5)] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-2"
                >
                  <RotateCcw size={14} />
                  <span>Request Rematch</span>
                </button>
              )}

              {rematchState === 'requesting' && (
                <div className="flex items-center gap-2 text-xs text-white/70 animate-pulse py-2">
                  <RotateCcw size={14} className="animate-spin" />
                  <span>Waiting for {opponentName} to accept...</span>
                </div>
              )}

              {rematchState === 'incoming' && (
                <div className="flex flex-col items-center gap-2 w-full">
                  <p className="text-xs font-semibold text-dark-accent">
                    {opponentName} requested a rematch!
                  </p>
                  <button
                    onClick={handleAcceptRematch}
                    className="w-full py-3 px-4 rounded-xl bg-dark-accent hover:bg-dark-accent/90 text-dark-base font-bold text-xs uppercase tracking-wider transition-all shadow-[3px_3px_0px_0px_rgba(0,0,0,0.5)] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                  >
                    Accept Rematch ✓
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-white/40 text-center max-w-xs">
              Tap any line between two dots. Complete the 4th side of a box to claim it with your heart and get an extra turn!
            </p>
          )}
        </section>
      </main>

      {/* Footer Identity Bar */}
      <footer className="flex h-11 items-center justify-between px-4 bg-dark-panel border-t border-white/10 shrink-0 text-xs text-white/50">
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: myPlayerColor }}
          />
          <span>
            You: <strong className="text-white font-medium">{myName}</strong> ({mySlot.toUpperCase()})
          </span>
        </span>
        <span className="flex items-center gap-1.5 text-white/40">
          <span>{scores.total}/25 claimed</span>
        </span>
      </footer>
    </div>
  );
}
