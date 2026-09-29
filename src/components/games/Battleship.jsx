import React, { useState, useEffect, useMemo } from 'react';
import Confetti from 'react-confetti';
import { Crosshair, Shield, RotateCcw, AlertTriangle, Flame, Shuffle } from 'lucide-react';
import { audioSynth } from '../../utils/audio';
import ShipGraphic from './ShipGraphic';

const COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function Battleship({
  roomCode,
  mySlot,
  myName,
  opponentName,
  socket,
  onExit,
}) {
  const [gameState, setGameState] = useState(null);
  const [activeTab, setActiveTab] = useState('target'); // 'target' (attack) | 'fleet' (defense)
  const [rematchState, setRematchState] = useState(null); // null | 'requesting' | 'incoming'
  const [sunkToast, setSunkToast] = useState(null);
  const [hasIncomingUnread, setHasIncomingUnread] = useState(false);
  const [windowDim, setWindowDim] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 600,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  // Track window dimensions for confetti
  useEffect(() => {
    const handleResize = () => {
      setWindowDim({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Request initial sync or start game
  useEffect(() => {
    if (!socket || !roomCode) return;

    socket.emit('bs_get_state', { code: roomCode }, (res) => {
      if (res?.ok && res.state) {
        setGameState(res.state);
      } else {
        socket.emit('bs_start_game', { code: roomCode });
      }
    });
  }, [socket, roomCode]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleGameStarted = (state) => {
      setGameState(state);
      setRematchState(null);
      setSunkToast(null);
      setHasIncomingUnread(false);
      setActiveTab('target');
    };

    const handleStateUpdate = (state) => {
      setGameState((prevState) => {
        // Check if a new shot just landed
        if (state.lastShot) {
          const isMyShot = state.lastShot.shooter === mySlot;

          // Sound effects
          if (state.lastShot.hit) {
            audioSynth.playExplosionSound();
          } else {
            audioSynth.playPlaceSound();
          }

          // Check for newly sunk ship toast
          if (state.lastShot.sunkShip) {
            const sunkName = state.lastShot.sunkShip.name;
            if (isMyShot) {
              setSunkToast(`💥 You sank their ${sunkName}!`);
            } else {
              setSunkToast(`⚠️ Opponent sank your ${sunkName}!`);
            }
            setTimeout(() => setSunkToast(null), 4000);
          }

          // If opponent shot at my fleet and I'm currently on target tab, alert
          if (!isMyShot) {
            setHasIncomingUnread(true);
          }
        }
        return state;
      });
    };

    const handleGameOver = ({ winner }) => {
      setGameState((prev) => (prev ? { ...prev, status: 'game_over', winner } : prev));
      audioSynth.playExplosionSound();
    };

    const handleRematchRequested = () => {
      setRematchState((prev) => (prev === 'requesting' ? 'requesting' : 'incoming'));
    };

    const handleRematchAccepted = () => {
      setRematchState(null);
      setSunkToast(null);
      setHasIncomingUnread(false);
    };

    socket.on('bs_game_started', handleGameStarted);
    socket.on('bs_state_update', handleStateUpdate);
    socket.on('bs_game_over', handleGameOver);
    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

    return () => {
      socket.off('bs_game_started', handleGameStarted);
      socket.off('bs_state_update', handleStateUpdate);
      socket.off('bs_game_over', handleGameOver);
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
    };
  }, [socket, mySlot]);

  // Derived state
  const isMyTurn = gameState?.currentTurn === mySlot;
  const isGameOver = gameState?.status === 'game_over';
  const winner = gameState?.winner;
  const opponentSlot = mySlot === 'p1' ? 'p2' : 'p1';

  // Opponent sunk ship cells set for instant lookup and highlighting
  const sunkCellsMap = useMemo(() => {
    const map = new Map();
    if (!gameState?.sunkOpponentShips) return map;
    for (const ship of gameState.sunkOpponentShips) {
      for (const c of ship.cells) {
        map.set(`${c.r},${c.c}`, ship);
      }
    }
    return map;
  }, [gameState?.sunkOpponentShips]);

  // Target Grid Map (My shots fired against opponent)
  const targetGridMap = useMemo(() => {
    const map = new Map();
    if (!gameState?.myShots) return map;
    for (const shot of gameState.myShots) {
      map.set(`${shot.r},${shot.c}`, shot);
    }
    return map;
  }, [gameState?.myShots]);

  // Fleet Grid Map (My ships & incoming opponent shots)
  const fleetGridMap = useMemo(() => {
    const shipCellMap = new Map();
    if (gameState?.myShips) {
      for (const ship of gameState.myShips) {
        for (const c of ship.cells) {
          shipCellMap.set(`${c.r},${c.c}`, { ship, cell: c });
        }
      }
    }

    const incomingMap = new Map();
    if (gameState?.incomingShots) {
      for (const shot of gameState.incomingShots) {
        incomingMap.set(`${shot.r},${shot.c}`, shot);
      }
    }

    return { shipCellMap, incomingMap };
  }, [gameState?.myShips, gameState?.incomingShots]);

  // Handle cell click on opponent's grid (Fire shot)
  const handleCellClick = (r, c) => {
    if (!isMyTurn || isGameOver) return;
    if (targetGridMap.has(`${r},${c}`)) return; // already targeted

    socket?.emit('bs_fire_shot', { code: roomCode, r, c });
  };

  // Rematch request
  const handleRequestRematch = () => {
    setRematchState('requesting');
    socket?.emit('request_rematch', { code: roomCode });
  };

  // Rearrange Fleet (reroll ship placements before match starts / any shot is fired)
  const canRearrange =
    !isGameOver &&
    (!gameState?.incomingShots || gameState.incomingShots.length === 0) &&
    (!gameState?.myShots || gameState.myShots.length === 0);

  const handleRearrangeFleet = () => {
    if (!canRearrange) return;
    audioSynth.playPlaceSound();
    socket?.emit('bs_rearrange_fleet', { code: roomCode });
  };

  // Counts of afloat ships
  const myAfloatCount = gameState?.myShips ? gameState.myShips.filter((s) => !s.isSunk).length : 5;
  const opponentAfloatCount = gameState?.opponentFleetStatus
    ? gameState.opponentFleetStatus.filter((s) => !s.isSunk).length
    : 5;

  const p1DisplayName = mySlot === 'p1' ? `${myName} (You)` : opponentName;
  const p2DisplayName = mySlot === 'p2' ? `${myName} (You)` : opponentName;

  const p1Afloat = mySlot === 'p1' ? myAfloatCount : opponentAfloatCount;
  const p2Afloat = mySlot === 'p2' ? myAfloatCount : opponentAfloatCount;

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none">
      {/* Victory Confetti */}
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={350}
            gravity={0.16}
          />
        </div>
      )}

      {/* Top Header */}
      <header className="bg-dark-panel border-b border-white/10 px-4 py-3 shrink-0">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-base">🚢</span>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Battleship</h2>
            <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/10 text-white/60">
              10x10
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

      {/* Main Game Content */}
      <main className="flex-1 flex flex-col items-center justify-between px-2.5 sm:px-4 py-3 max-w-4xl w-full mx-auto">
        {/* Status & Player Header Panel */}
        <section className="w-full flex flex-col items-center gap-2.5">
          {/* Players Status Cards */}
          <div className="grid grid-cols-2 gap-2.5 w-full max-w-[440px]">
            {/* P1 Card */}
            <div
              className={`flex items-center justify-between p-2 sm:p-2.5 rounded-xl border-2 transition-all ${
                gameState?.currentTurn === 'p1' && !isGameOver
                  ? 'border-brand-pink bg-brand-pink/10 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.6)]'
                  : 'border-white/10 bg-dark-panel shadow-[2px_2px_0px_0px_rgba(0,0,0,0.4)]'
              }`}
            >
              <div className="truncate min-w-0">
                <p className="text-xs font-semibold truncate text-white">{p1DisplayName}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-white/40 uppercase">P1 • Pink</span>
                  <span className="text-[10px] text-brand-pink font-bold">{p1Afloat}/5 Ships</span>
                </div>
              </div>
              {gameState?.currentTurn === 'p1' && !isGameOver && (
                <span className="h-2 w-2 rounded-full bg-brand-pink animate-ping shrink-0 ml-1" />
              )}
            </div>

            {/* P2 Card */}
            <div
              className={`flex items-center justify-between p-2 sm:p-2.5 rounded-xl border-2 transition-all ${
                gameState?.currentTurn === 'p2' && !isGameOver
                  ? 'border-brand-blue bg-brand-blue/10 shadow-[3px_3px_0px_0px_rgba(0,0,0,0.6)]'
                  : 'border-white/10 bg-dark-panel shadow-[2px_2px_0px_0px_rgba(0,0,0,0.4)]'
              }`}
            >
              <div className="truncate min-w-0">
                <p className="text-xs font-semibold truncate text-white">{p2DisplayName}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-white/40 uppercase">P2 • Blue</span>
                  <span className="text-[10px] text-brand-blue font-bold">{p2Afloat}/5 Ships</span>
                </div>
              </div>
              {gameState?.currentTurn === 'p2' && !isGameOver && (
                <span className="h-2 w-2 rounded-full bg-brand-blue animate-ping shrink-0 ml-1" />
              )}
            </div>
          </div>

          {/* Turn / Game Over Announcement Banner */}
          <div className="w-full max-w-[440px] text-center min-h-[28px] flex items-center justify-center">
            {isGameOver ? (
              <h3
                className="text-sm sm:text-base font-bold tracking-wider uppercase font-mono"
                style={{ color: winner === mySlot ? '#D6F24C' : '#CF005A' }}
              >
                {winner === mySlot ? 'Fleet Victory! 🎉' : `${opponentName} Sunk Your Fleet!`}
              </h3>
            ) : (
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/90">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    isMyTurn ? 'bg-dark-accent animate-ping' : 'bg-white/30'
                  }`}
                />
                <span>
                  {isMyTurn
                    ? 'Your Turn — Tap coordinate to fire!'
                    : `Waiting for ${opponentName} to fire...`}
                </span>
              </div>
            )}
          </div>

          {/* Sunk Ship Toast Alert */}
          {sunkToast && (
            <div className="w-full max-w-[440px] bg-brand-pink/20 border-2 border-brand-pink rounded-xl p-2 text-center text-xs font-bold text-white uppercase tracking-wider animate-in fade-in shadow-[3px_3px_0px_0px_rgba(0,0,0,0.6)] flex items-center justify-center gap-2">
              <Flame size={15} className="text-brand-pink animate-bounce" />
              <span>{sunkToast}</span>
            </div>
          )}

          {/* Mobile View Tabs (< 768px) */}
          <div className="md:hidden flex w-full max-w-[400px] gap-2 pt-1">
            <button
              onClick={() => {
                setActiveTab('target');
              }}
              className={`flex-1 py-2 px-3 rounded-xl border-2 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'target'
                  ? 'bg-dark-accent text-dark-base border-dark-accent shadow-[2px_2px_0px_0px_rgba(255,255,255,0.2)]'
                  : 'bg-dark-panel text-white/60 border-white/10 hover:text-white'
              }`}
            >
              <Crosshair size={14} />
              <span>Target Grid</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('fleet');
                setHasIncomingUnread(false);
              }}
              className={`flex-1 py-2 px-3 rounded-xl border-2 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer relative ${
                activeTab === 'fleet'
                  ? 'bg-dark-accent text-dark-base border-dark-accent shadow-[2px_2px_0px_0px_rgba(255,255,255,0.2)]'
                  : 'bg-dark-panel text-white/60 border-white/10 hover:text-white'
              }`}
            >
              <Shield size={14} />
              <span>Your Fleet</span>
              {hasIncomingUnread && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-red opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-brand-red"></span>
                </span>
              )}
            </button>
          </div>
        </section>

        {/* Grids Container (Responsive side-by-side on desktop, tabbed on mobile) */}
        <section className="w-full flex flex-col md:flex-row items-center justify-center gap-4 sm:gap-6 my-auto py-2">
          {/* 1. TARGET GRID (ATTACK OPPONENT) */}
          <div
            className={`w-full max-w-[360px] sm:max-w-[390px] flex-col items-center gap-2 ${
              activeTab === 'target' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <div className="flex items-center justify-between w-full px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-dark-accent flex items-center gap-1.5">
                <Crosshair size={13} />
                Target Waters (Opponent)
              </span>
              <span className="text-[10px] text-white/40 uppercase">
                {5 - opponentAfloatCount}/5 Sunk
              </span>
            </div>

            {/* Target 10x10 Board */}
            <div className="w-full aspect-square rounded-2xl bg-[#1c1917] p-2 sm:p-2.5 border-2 border-white/10 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.6)] flex flex-col">
              {/* Column Labels A-J */}
              <div className="grid grid-cols-11 gap-0.5 text-center text-[9px] sm:text-[10px] text-white/40 pb-1 font-bold">
                <div />
                {COLS.map((col) => (
                  <div key={col}>{col}</div>
                ))}
              </div>

              {/* Rows 1-10 */}
              <div className="flex-1 flex flex-col gap-0.5">
                {ROWS.map((rowNum, r) => (
                  <div key={rowNum} className="flex-1 grid grid-cols-11 gap-0.5 items-center">
                    {/* Row Label */}
                    <div className="text-center text-[9px] sm:text-[10px] text-white/40 font-bold">
                      {rowNum}
                    </div>

                    {/* 10 Cells in Row */}
                    {COLS.map((colLetter, c) => {
                      const shot = targetGridMap.get(`${r},${c}`);
                      const sunkShip = sunkCellsMap.get(`${r},${c}`);

                      let cellContent = null;
                      let cellStyle =
                        'bg-dark-base border border-white/10 hover:border-brand-pink/50 cursor-pointer active:scale-95';

                      if (sunkShip) {
                        // Ship is completely sunk
                        cellStyle =
                          'bg-brand-pink text-white border-2 border-white shadow-[0_0_8px_rgba(207,0,90,0.6)] font-bold';
                        cellContent = <span className="text-xs">💥</span>;
                      } else if (shot?.hit) {
                        // Hit on unsunk ship
                        cellStyle =
                          'bg-brand-red text-white border border-brand-red shadow-[0_0_6px_rgba(178,9,0,0.5)] font-bold';
                        cellContent = <span className="text-xs">💥</span>;
                      } else if (shot && !shot.hit) {
                        // Missed shot
                        cellStyle = 'bg-dark-base/60 border border-white/5 text-white/40';
                        cellContent = <span className="text-[9px] text-cyan-300">•</span>;
                      } else if (!isMyTurn || isGameOver) {
                        cellStyle = 'bg-dark-base border border-white/5 cursor-not-allowed opacity-90';
                      }

                      return (
                        <button
                          key={`${r}-${c}`}
                          type="button"
                          onClick={() => handleCellClick(r, c)}
                          disabled={Boolean(shot) || !isMyTurn || isGameOver}
                          aria-label={`Target ${colLetter}${rowNum}`}
                          className={`w-full h-full rounded-sm sm:rounded flex items-center justify-center transition-all select-none p-0 ${cellStyle}`}
                        >
                          {cellContent}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Target Fleet Status HUD */}
            <div className="w-full flex items-center justify-between px-1 text-[10px] text-white/50 pt-0.5">
              {gameState?.opponentFleetStatus?.map((ship) => (
                <span
                  key={ship.id}
                  className={`px-1.5 py-0.5 rounded border ${
                    ship.isSunk
                      ? 'bg-brand-pink/20 text-brand-pink border-brand-pink/40 line-through'
                      : 'bg-dark-panel text-white/60 border-white/10'
                  }`}
                >
                  {ship.icon} {ship.name[0]}·{ship.size}
                </span>
              ))}
            </div>
          </div>

          {/* 2. FLEET GRID (YOUR DEFENSE) */}
          <div
            className={`w-full max-w-[360px] sm:max-w-[390px] flex-col items-center gap-2 ${
              activeTab === 'fleet' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <div className="flex items-center justify-between w-full px-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-blue flex items-center gap-1.5">
                  <Shield size={13} />
                  Your Fleet Waters
                </span>
                {canRearrange && (
                  <button
                    type="button"
                    onClick={handleRearrangeFleet}
                    className="px-2 py-0.5 rounded-md bg-dark-panel border border-brand-blue/40 hover:border-brand-blue text-brand-blue text-[9px] sm:text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all shadow-[1px_1px_0px_0px_rgba(0,0,0,0.5)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
                    title="Generate new random ship placement"
                  >
                    <Shuffle size={11} />
                    <span>Rearrange</span>
                  </button>
                )}
              </div>
              <span className="text-[10px] text-white/40 uppercase">
                {myAfloatCount}/5 Afloat
              </span>
            </div>

            {/* Fleet 10x10 Board */}
            <div className="w-full aspect-square rounded-2xl bg-[#1c1917] p-2 sm:p-2.5 border-2 border-white/10 shadow-[4px_4px_0px_0px_rgba(0,0,0,0.6)] flex flex-col">
              {/* Column Labels A-J */}
              <div className="grid grid-cols-11 gap-0.5 text-center text-[9px] sm:text-[10px] text-white/40 pb-1 font-bold">
                <div />
                {COLS.map((col) => (
                  <div key={col}>{col}</div>
                ))}
              </div>

              {/* Rows 1-10 + Continuous Fleet Ships & Hit Overlays */}
              <div className="flex-1 grid grid-cols-11 grid-rows-10 gap-0.5 relative min-h-0">
                {/* 1. Row Labels in Column 1 */}
                {ROWS.map((rowNum, r) => (
                  <div
                    key={`fleet-row-${rowNum}`}
                    style={{ gridColumn: 1, gridRow: r + 1 }}
                    className="flex items-center justify-center text-center text-[9px] sm:text-[10px] text-white/40 font-bold select-none"
                  >
                    {rowNum}
                  </div>
                ))}

                {/* 2. Grid Water Cells (Columns 2 to 11) */}
                {ROWS.map((rowNum, r) =>
                  COLS.map((colLetter, c) => {
                    const incoming = fleetGridMap.incomingMap.get(`${r},${c}`);

                    // Subtle background water tile
                    let cellBg = 'bg-dark-base/40 border border-white/5';
                    let cellContent = null;

                    if (incoming && !incoming.hit) {
                      // Miss in water
                      cellBg = 'bg-dark-base/70 border border-white/5';
                      cellContent = <span className="text-[9px] text-cyan-300">•</span>;
                    }

                    return (
                      <div
                        key={`fleet-cell-${r}-${c}`}
                        style={{ gridColumn: c + 2, gridRow: r + 1 }}
                        className={`w-full h-full rounded-sm sm:rounded flex items-center justify-center select-none p-0 relative ${cellBg}`}
                      >
                        {cellContent}
                      </div>
                    );
                  })
                )}

                {/* 3. Ships Layer: Continuous vessels spanning exact cells & gaps */}
                {gameState?.myShips?.map((ship) => {
                  const minR = Math.min(...ship.cells.map((c) => c.r));
                  const minC = Math.min(...ship.cells.map((c) => c.c));
                  const colSpan = ship.isHorizontal ? ship.size : 1;
                  const rowSpan = ship.isHorizontal ? 1 : ship.size;

                  return (
                    <div
                      key={`ship-layer-${ship.id}`}
                      style={{
                        gridColumn: `${minC + 2} / span ${colSpan}`,
                        gridRow: `${minR + 1} / span ${rowSpan}`,
                      }}
                      className="relative z-10 w-full h-full flex items-center justify-center pointer-events-none p-0.5 sm:p-1"
                    >
                      <ShipGraphic ship={ship} />
                    </div>
                  );
                })}

                {/* 4. Hit & Damage Layer: Per-segment damage on top of ship graphic */}
                {gameState?.myShips?.flatMap((ship) =>
                  ship.cells
                    .filter((c) => c.hit)
                    .map((c) => (
                      <div
                        key={`ship-hit-${ship.id}-${c.r}-${c.c}`}
                        style={{
                          gridColumn: c.c + 2,
                          gridRow: c.r + 1,
                        }}
                        className={`relative z-20 w-full h-full rounded-sm sm:rounded flex items-center justify-center pointer-events-none p-0 animate-in fade-in duration-200 ${
                          ship.isSunk
                            ? 'bg-brand-pink/35 border border-brand-pink text-white shadow-[0_0_8px_rgba(207,0,90,0.6)]'
                            : 'bg-brand-red/45 border border-brand-red text-white shadow-[0_0_8px_rgba(178,9,0,0.7)]'
                        }`}
                      >
                        <span className="text-xs sm:text-sm drop-shadow">💥</span>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* Fleet Status HUD */}
            <div className="w-full flex items-center justify-between px-1 text-[10px] text-white/50 pt-0.5">
              {gameState?.myShips?.map((ship) => (
                <span
                  key={ship.id}
                  className={`px-1.5 py-0.5 rounded border ${
                    ship.isSunk
                      ? 'bg-brand-pink/20 text-brand-pink border-brand-pink/40 line-through'
                      : 'bg-dark-panel text-dark-accent border-dark-accent/30'
                  }`}
                >
                  {ship.icon} {ship.name[0]}·{ship.size}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Game Over Action Card */}
        {isGameOver && (
          <div className="w-full max-w-[420px] bg-dark-panel border-2 border-white/15 rounded-2xl p-4 sm:p-5 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,0.8)] mt-2 animate-in fade-in">
            <div className="text-3xl mb-1">{winner === mySlot ? '🏆' : '💥'}</div>
            <h3 className="text-base font-bold text-white uppercase font-mono tracking-wider mb-1">
              {winner === mySlot ? 'NAVAL VICTORY!' : 'FLEET DESTROYED'}
            </h3>
            <p className="text-xs text-white/60 mb-3 font-mono">
              {winner === mySlot
                ? `You sank all 5 of ${opponentName}'s ships!`
                : `${opponentName} sank your entire fleet!`}
            </p>

            <button
              onClick={handleRequestRematch}
              disabled={rematchState === 'requesting'}
              className="w-full py-3 px-4 rounded-xl bg-brand-pink text-white font-mono font-bold text-xs uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <RotateCcw size={14} />
              <span>
                {rematchState === 'requesting'
                  ? 'Waiting for partner...'
                  : rematchState === 'incoming'
                  ? 'Accept Rematch!'
                  : 'Play Rematch'}
              </span>
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
