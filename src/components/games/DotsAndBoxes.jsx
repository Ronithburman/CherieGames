import React, { useState, useEffect, useMemo } from 'react';
import LeaveButton from '../ui/LeaveButton';
import Confetti from 'react-confetti';
import { audioSynth } from '../../utils/audio';
import { gameAudio } from '../../utils/gameAudio';
import { useRematch } from '../../hooks/useRematch';
import GameOverlay from '../ui/GameOverlay';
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
  const [hoveredEdge, setHoveredEdge] = useState(null); // { type: 'h'|'v', r, c } | null
  const [showInfo, setShowInfo] = useState(false);
  const { rematchState, requestRematch, acceptRematch } = useRematch(socket, roomCode, () => {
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
  });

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

    socket.on('game_state_update', handleGameStateUpdate);
    socket.on('game_ended', handleGameEnded);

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
    requestRematch();
    socket.emit('request_rematch', { code: roomCode });
  };

  const handleAcceptRematch = () => {
    socket.emit('request_rematch', { code: roomCode });
  };

  const p1Color = '#FF2E93'; // Hot Pink
  const p2Color = '#0EA5E9'; // Electric Blue

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#6EE7B7] text-ink font-rubik relative overflow-hidden">
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti 
            width={windowDim.width} 
            height={windowDim.height} 
            recycle={false} 
            numberOfPieces={400} 
            gravity={0.15}
            colors={['#FF2E93', '#0EA5E9', '#ffffff', '#141210']}
          />
        </div>
      )}

      <GameOverlay 
        winner={winner}
        mySlot={mySlot}
        myName={myName}
        opponentName={opponentName}
        isDraw={isDraw}
        rematchState={rematchState}
        onRequestRematch={requestRematch}
        onAcceptRematch={acceptRematch}
        onExit={onExit}
      />

      {/* Header */}
      <header className="flex justify-between items-center px-6 relative z-10 shrink-0 w-full pt-4 pb-2 mx-auto max-w-5xl">
        <h2 className="font-black uppercase text-2xl tracking-tight text-ink">Dots & Boxes</h2>
        <LeaveButton onClick={onExit} />
      </header>

      {/* Main game area */}
      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col lg:flex-row items-center justify-center p-4 gap-8 lg:gap-12 relative z-10">
        
        {/* Player 2 (Top/Right in desktop) - ELECTRIC BLUE */}
        <div className={`flex items-center gap-3 shrink-0 order-1 lg:order-3 z-20 px-4 py-2 rounded-full border-[3px] border-ink bg-cream text-ink shadow-[4px_4px_0_var(--ink)] transition-all duration-200 ease-out relative ${currentTurn === 'p2' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--ink)] border-[#0EA5E9]' : 'opacity-80 grayscale-[20%]'}`}>
          <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-ink bg-[#0EA5E9] text-white font-black text-lg">
             {scores.p2}
          </div>
          <span className="font-black uppercase text-sm pr-2">{mySlot === 'p2' ? myName : opponentName}</span>
          
          {/* Turn Sticker for P2 */}
          {currentTurn === 'p2' && !isGameOver && (
            <div className="absolute -top-3 -right-2 bg-yellow text-ink font-black text-[10px] uppercase px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[8deg] z-10">
              {mySlot === 'p2' ? 'YOUR TURN' : 'TURN'}
            </div>
          )}
        </div>

        {/* Board Container */}
        <div className="order-2 relative z-10 w-full max-w-[460px] mx-auto bg-cream border-[4px] border-ink p-4 sm:p-6 rounded-xl shadow-[12px_12px_0_var(--ink)]">
          <svg viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`} className="w-full h-auto touch-none select-none overflow-visible">
            
            {/* Captured Boxes Backgrounds */}
            {boxes.map((row, r) =>
              row.map((owner, c) => {
                if (!owner) return null;
                const x = getDotX(c);
                const y = getDotY(r);
                const isP1 = owner === 'p1';
                const fillColor = isP1 ? p1Color : p2Color;

                return (
                  <g key={`boxbg-${r}-${c}`}>
                    <rect
                      x={x + 6}
                      y={y + 6}
                      width={STEP - 12}
                      height={STEP - 12}
                      rx={8}
                      fill={fillColor}
                      stroke="var(--ink)"
                      strokeWidth={4}
                    />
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
                const isHovered = hoveredEdge && hoveredEdge.type === 'h' && hoveredEdge.r === r && hoveredEdge.c === c;

                const strokeColor = isDrawn ? (edgeOwner === 'p1' ? p1Color : p2Color) : 'var(--ink)';

                return (
                  <g key={`hedge-${r}-${c}`}>
                    <line
                      x1={x1}
                      y1={y}
                      x2={x2}
                      y2={y}
                      stroke={strokeColor}
                      strokeWidth={isDrawn ? 8 : (isHovered ? 4 : 0)}
                      strokeLinecap="round"
                      strokeDasharray={isDrawn ? undefined : '4 6'}
                      opacity={isDrawn ? 1 : (isHovered ? 0.3 : 0)}
                    />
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
                const isHovered = hoveredEdge && hoveredEdge.type === 'v' && hoveredEdge.r === r && hoveredEdge.c === c;

                const strokeColor = isDrawn ? (edgeOwner === 'p1' ? p1Color : p2Color) : 'var(--ink)';

                return (
                  <g key={`vedge-${r}-${c}`}>
                    <line
                      x1={x}
                      y1={y1}
                      x2={x}
                      y2={y2}
                      stroke={strokeColor}
                      strokeWidth={isDrawn ? 8 : (isHovered ? 4 : 0)}
                      strokeLinecap="round"
                      strokeDasharray={isDrawn ? undefined : '4 6'}
                      opacity={isDrawn ? 1 : (isHovered ? 0.3 : 0)}
                    />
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

            {/* Dots */}
            {Array.from({ length: DOTS_COUNT }).map((_, r) =>
              Array.from({ length: DOTS_COUNT }).map((_, c) => {
                const x = getDotX(c);
                const y = getDotY(r);
                return (
                  <circle
                    key={`dot-${r}-${c}`}
                    cx={x}
                    cy={y}
                    r={6}
                    fill="var(--ink)"
                  />
                );
              })
            )}
          </svg>
        </div>

        {/* Player 1 (Bottom/Left in desktop) - HOT PINK */}
        <div className={`flex items-center gap-3 shrink-0 order-3 lg:order-1 z-20 px-4 py-2 mt-6 lg:mt-8 rounded-full border-[3px] border-ink bg-cream text-ink shadow-[4px_4px_0_var(--ink)] transition-all duration-200 ease-out relative ${currentTurn === 'p1' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--ink)] border-[#FF2E93]' : 'opacity-80 grayscale-[20%]'}`}>
          <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-ink bg-[#FF2E93] text-white font-black text-lg">
             {scores.p1}
          </div>
          <span className="font-black uppercase text-sm pr-2">{mySlot === 'p1' ? myName : opponentName}</span>
          
          {/* Turn Sticker for P1 */}
          {currentTurn === 'p1' && !isGameOver && (
            <div className="absolute -top-3 -right-2 bg-yellow text-ink font-black text-[10px] uppercase px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[8deg] z-10">
              {mySlot === 'p1' ? 'YOUR TURN' : 'TURN'}
            </div>
          )}
        </div>
      </main>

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
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/50 backdrop-blur-sm p-4">
          <div className="bg-cream border-[4px] border-ink p-6 rounded-xl shadow-[8px_8px_0_var(--ink)] max-w-sm w-full relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-red-500 shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
              aria-label="Close"
            >
              X
            </button>
            <h3 className="font-black text-xl uppercase mb-3 text-ink">How to Play</h3>
            <p className="text-sm font-medium text-ink/80 leading-relaxed">
              Tap any line between two dots to draw an edge. Complete the 4th side of a box to claim it with your color. When you claim a box, you get an extra turn! Claim the most boxes to win.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
