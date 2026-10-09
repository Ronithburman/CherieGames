import React, { useState, useEffect, useMemo } from 'react';
import LeaveButton from '../ui/LeaveButton';
import Confetti from 'react-confetti';
import { Crosshair, Shield, RotateCcw, AlertTriangle, Flame, Shuffle } from 'lucide-react';
import starCreamSvg from '../../assets/home/whitestar-v3.svg';
import starYellowSvg from '../../assets/home/yellowstar-v3.svg';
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
  const [showInfo, setShowInfo] = useState(false);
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
    <div className="flex min-h-dvh flex-col bg-[#ECFCCB] text-[#0F172A] font-rubik select-none relative overflow-hidden">
      {/* Background Stars */}
      <div className="absolute inset-0 pointer-events-none opacity-40 mix-blend-overlay">
        <div className="absolute top-10 left-10 w-8 h-8 opacity-60 animate-[pulse_3s_ease-in-out_infinite]" style={{ backgroundImage: `url(${starCreamSvg})`, backgroundSize: 'contain', backgroundRepeat: 'no-repeat' }} />
        <div className="absolute top-40 right-20 w-12 h-12 opacity-80 animate-[bounce_4s_ease-in-out_infinite]" style={{ backgroundImage: `url(${starYellowSvg})`, backgroundSize: 'contain', backgroundRepeat: 'no-repeat' }} />
        <div className="absolute bottom-20 left-1/4 w-10 h-10 opacity-70 animate-[pulse_4s_ease-in-out_infinite]" style={{ backgroundImage: `url(${starYellowSvg})`, backgroundSize: 'contain', backgroundRepeat: 'no-repeat' }} />
        <div className="absolute top-1/3 left-1/2 w-6 h-6 opacity-50 animate-[ping_5s_ease-in-out_infinite]" style={{ backgroundImage: `url(${starCreamSvg})`, backgroundSize: 'contain', backgroundRepeat: 'no-repeat' }} />
      </div>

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
      <header className="bg-white border-b-[4px] border-[#0F172A] px-4 py-3 shrink-0 z-10 relative shadow-sm">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-xl drop-shadow-md">🚢</span>
            <h2 className="text-base font-black uppercase tracking-wider text-[#0F172A]">Battleship</h2>
            <span className="text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-sm bg-[#581C87] text-white">
              10x10
            </span>
          </div>
          <LeaveButton onClick={onExit} />
        </div>
      </header>

      {/* Main Game Content */}
      <main className="flex-1 flex flex-col items-center justify-center gap-4 sm:gap-6 px-2.5 sm:px-4 py-3 max-w-4xl w-full mx-auto">
        {/* Status & Player Header Panel */}
        <section className="w-full flex flex-col items-center gap-2.5">
          {/* Players Status Cards */}
          <div className="flex flex-wrap items-center justify-center gap-4 w-full max-w-[440px]">
            {/* P1 Card */}
            <div
              className={`flex items-center px-4 py-2 sm:py-2.5 rounded-xl border-[3px] transition-all relative z-10 w-fit ${gameState?.currentTurn === 'p1' && !isGameOver
                  ? 'border-[#0F172A] bg-white shadow-[4px_4px_0px_#0F172A]'
                  : 'border-[#0F172A] bg-[#F3F4F6] opacity-80'
                }`}
            >
              <div className="truncate min-w-0">
                <p className="text-xs font-black truncate text-[#0F172A]">{p1DisplayName}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-[#0F172A]/60 font-bold uppercase">P1</span>
                  <span className="text-[10px] px-1 rounded-sm bg-[#EC4899] text-white border border-[#0F172A] font-black">{p1Afloat}/5 Ships</span>
                </div>
              </div>
              {gameState?.currentTurn === 'p1' && !isGameOver && (
                <div className="absolute -top-3 -right-2 bg-[#0F172A] text-white font-black text-[10px] uppercase px-2 py-0.5 border-2 border-white shadow-[2px_2px_0_white] rotate-[8deg] z-10">
                  {mySlot === 'p1' ? 'YOUR TURN' : 'TURN'}
                </div>
              )}
            </div>

            {/* P2 Card */}
            <div
              className={`flex items-center px-4 py-2 sm:py-2.5 rounded-xl border-[3px] transition-all relative z-10 w-fit ${gameState?.currentTurn === 'p2' && !isGameOver
                  ? 'border-[#0F172A] bg-white shadow-[4px_4px_0px_#0F172A]'
                  : 'border-[#0F172A] bg-[#F3F4F6] opacity-80'
                }`}
            >
              <div className="truncate min-w-0">
                <p className="text-xs font-black truncate text-[#0F172A]">{p2DisplayName}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-[#0F172A]/60 font-bold uppercase">P2</span>
                  <span className="text-[10px] px-1 rounded-sm bg-[#A3E635] text-[#0F172A] border border-[#0F172A] font-black">{p2Afloat}/5 Ships</span>
                </div>
              </div>
              {gameState?.currentTurn === 'p2' && !isGameOver && (
                <div className="absolute -top-3 -right-2 bg-[#0F172A] text-white font-black text-[10px] uppercase px-2 py-0.5 border-2 border-white shadow-[2px_2px_0_white] rotate-[8deg] z-10">
                  {mySlot === 'p2' ? 'YOUR TURN' : 'TURN'}
                </div>
              )}
            </div>
          </div>

          {/* Game Over Announcement Banner */}
          {isGameOver && (
            <div className="w-full max-w-[440px] text-center flex items-center justify-center relative z-10 mt-1">
              <h3
                className="text-sm sm:text-base font-black tracking-wider uppercase"
                style={{ color: winner === mySlot ? '#A3E635' : '#EC4899', textShadow: '2px 2px 0px #0F172A' }}
              >
                {winner === mySlot ? 'Fleet Victory! 🎉' : `${opponentName} Sunk Your Fleet!`}
              </h3>
            </div>
          )}

          {/* Sunk Ship Toast Alert */}
          {sunkToast && (
            <div className="w-full max-w-[440px] bg-[#EC4899] border-[3px] border-[#0F172A] rounded-xl p-2 text-center text-xs font-black text-white uppercase tracking-wider animate-in fade-in shadow-[4px_4px_0_#0F172A] flex items-center justify-center gap-2 relative z-10">
              <Flame size={15} className="text-white animate-bounce" />
              <span>{sunkToast}</span>
            </div>
          )}

          {/* Mobile View Tabs (< 768px) */}
          <div className="md:hidden flex w-full max-w-[400px] gap-2 pt-1 relative z-10">
            <button
              onClick={() => {
                setActiveTab('target');
              }}
              className={`flex-1 py-2 px-3 rounded-xl border-[3px] font-rubik text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${activeTab === 'target'
                  ? 'bg-white text-[#0F172A] border-[#0F172A] shadow-[4px_4px_0px_#0F172A] translate-y-[-2px] translate-x-[-2px]'
                  : 'bg-[#F3F4F6] text-[#0F172A]/60 border-[#0F172A] opacity-80'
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
              className={`flex-1 py-2 px-3 rounded-xl border-[3px] font-rubik text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer relative ${activeTab === 'fleet'
                  ? 'bg-white text-[#0F172A] border-[#0F172A] shadow-[4px_4px_0px_#0F172A] translate-y-[-2px] translate-x-[-2px]'
                  : 'bg-[#F3F4F6] text-[#0F172A]/60 border-[#0F172A] opacity-80'
                }`}
            >
              <Shield size={14} />
              <span>Your Fleet</span>
              {hasIncomingUnread && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EC4899] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-[#EC4899] border border-[#0F172A]"></span>
                </span>
              )}
            </button>
          </div>
        </section>

        {/* Grids Container (Responsive side-by-side on desktop, tabbed on mobile) */}
        <section className="w-full flex flex-col md:flex-row items-center justify-center gap-4 sm:gap-6 py-2 relative z-10">
          {/* 1. TARGET GRID (ATTACK OPPONENT) */}
          <div
            className={`w-full max-w-[360px] sm:max-w-[390px] flex-col items-center gap-2 ${activeTab === 'target' ? 'flex' : 'hidden md:flex'
              }`}
          >
            <div className="flex items-center justify-between w-full px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                <Crosshair size={13} strokeWidth={3} />
                Target Waters (Opponent)
              </span>
              <span className="text-[10px] text-[#0F172A]/60 font-bold uppercase">
                {5 - opponentAfloatCount}/5 Sunk
              </span>
            </div>

            {/* Target 10x10 Board */}
            <div className="w-full aspect-square rounded-2xl bg-white p-2 sm:p-2.5 border-[4px] border-[#0F172A] shadow-[8px_8px_0px_#0F172A] flex flex-col">
              {/* Column Labels A-J */}
              <div className="grid grid-cols-11 gap-0.5 text-center text-[9px] sm:text-[10px] text-[#0F172A]/50 pb-1 font-black">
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
                    <div className="text-center text-[9px] sm:text-[10px] text-[#0F172A]/50 font-black">
                      {rowNum}
                    </div>

                    {/* 10 Cells in Row */}
                    {COLS.map((colLetter, c) => {
                      const shot = targetGridMap.get(`${r},${c}`);
                      const sunkShip = sunkCellsMap.get(`${r},${c}`);

                      let cellContent = null;
                      let cellStyle =
                        'bg-[#581C87] border-[2px] border-[#0F172A] cursor-pointer hover:bg-[#6D28D9] active:scale-95 shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)]';

                      if (sunkShip) {
                        cellStyle =
                          'bg-[#EC4899] text-white border-[2px] border-[#0F172A] shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)] font-black';
                        cellContent = <span className="text-sm drop-shadow-md">💥</span>;
                      } else if (shot?.hit) {
                        cellStyle =
                          'bg-[#EC4899] text-white border-[2px] border-[#0F172A] shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)] font-black';
                        cellContent = <span className="text-sm drop-shadow-md">💥</span>;
                      } else if (shot && !shot.hit) {
                        cellStyle = 'bg-[#F3E8FF] border-[2px] border-[#0F172A] text-[#0F172A] shadow-[inset_0_-2px_0_rgba(0,0,0,0.1)]';
                        cellContent = <span className="text-xs font-black">X</span>;
                      } else if (!isMyTurn || isGameOver) {
                        cellStyle = 'bg-[#581C87]/80 border-[2px] border-[#0F172A] cursor-not-allowed';
                      }

                      return (
                        <button
                          key={`${r}-${c}`}
                          type="button"
                          onClick={() => handleCellClick(r, c)}
                          disabled={Boolean(shot) || !isMyTurn || isGameOver}
                          aria-label={`Target ${colLetter}${rowNum}`}
                          className={`w-full h-full rounded-sm flex items-center justify-center transition-all select-none p-0 ${cellStyle}`}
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
            <div className="w-full flex items-center justify-between px-1 text-[10px] font-bold text-[#0F172A]/60 pt-0.5">
              {gameState?.opponentFleetStatus?.map((ship) => (
                <span
                  key={ship.id}
                  className={`px-1.5 py-0.5 rounded-sm border-[2px] ${ship.isSunk
                      ? 'bg-[#EC4899] text-white border-[#0F172A] line-through decoration-2'
                      : 'bg-white text-[#0F172A] border-[#0F172A]'
                    }`}
                >
                  {ship.icon} {ship.name[0]}·{ship.size}
                </span>
              ))}
            </div>
          </div>

          {/* 2. FLEET GRID (YOUR DEFENSE) */}
          <div
            className={`w-full max-w-[360px] sm:max-w-[390px] flex-col items-center gap-2 relative z-10 ${activeTab === 'fleet' ? 'flex' : 'hidden md:flex'
              }`}
          >
            <div className="flex items-center justify-between w-full px-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                  <Shield size={13} strokeWidth={3} />
                  Your Fleet Waters
                </span>
                {canRearrange && (
                  <button
                    type="button"
                    onClick={handleRearrangeFleet}
                    className="px-2 py-0.5 rounded-md bg-white border-[2px] border-[#0F172A] hover:bg-[#A3E635] text-[#0F172A] text-[9px] sm:text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all shadow-[2px_2px_0px_#0F172A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
                    title="Generate new random ship placement"
                  >
                    <Shuffle size={11} strokeWidth={3} />
                    <span>Rearrange</span>
                  </button>
                )}
              </div>
              <span className="text-[10px] text-[#0F172A]/60 font-bold uppercase">
                {myAfloatCount}/5 Afloat
              </span>
            </div>

            {/* Fleet 10x10 Board */}
            <div className="w-full aspect-square rounded-2xl bg-white p-2 sm:p-2.5 border-[4px] border-[#0F172A] shadow-[8px_8px_0px_#0F172A] flex flex-col">
              {/* Column Labels A-J */}
              <div className="grid grid-cols-11 gap-0.5 text-center text-[9px] sm:text-[10px] text-[#0F172A]/50 pb-1 font-black">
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
                    className="flex items-center justify-center text-center text-[9px] sm:text-[10px] text-[#0F172A]/50 font-black select-none"
                  >
                    {rowNum}
                  </div>
                ))}

                {/* 2. Grid Water Cells (Columns 2 to 11) */}
                {ROWS.map((rowNum, r) =>
                  COLS.map((colLetter, c) => {
                    const incoming = fleetGridMap.incomingMap.get(`${r},${c}`);

                    // Subtle background water tile
                    let cellBg = 'bg-[#CFF7FF] border-[2px] border-[#0F172A] shadow-[inset_0_-2px_0_rgba(0,0,0,0.1)]';
                    let cellContent = null;

                    if (incoming && !incoming.hit) {
                      // Miss in water
                      cellBg = 'bg-[#F3E8FF] border-[2px] border-[#0F172A] shadow-[inset_0_-2px_0_rgba(0,0,0,0.1)]';
                      cellContent = <span className="text-xs font-black text-[#0F172A]">X</span>;
                    }

                    return (
                      <div
                        key={`fleet-cell-${r}-${c}`}
                        style={{ gridColumn: c + 2, gridRow: r + 1 }}
                        className={`w-full h-full rounded-sm flex items-center justify-center select-none p-0 relative ${cellBg}`}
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
                        className={`relative z-20 w-full h-full rounded-sm flex items-center justify-center pointer-events-none p-0 animate-in fade-in duration-200 bg-[#EC4899] border-[2px] border-[#0F172A] text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.2)]`}
                      >
                        <span className="text-xs sm:text-sm drop-shadow-md">💥</span>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* Fleet Status HUD */}
            <div className="w-full flex items-center justify-between px-1 text-[10px] font-bold text-[#0F172A]/60 pt-0.5">
              {gameState?.myShips?.map((ship) => (
                <span
                  key={ship.id}
                  className={`px-1.5 py-0.5 rounded-sm border-[2px] ${ship.isSunk
                      ? 'bg-[#EC4899] text-white border-[#0F172A] line-through decoration-2'
                      : 'bg-white text-[#0F172A] border-[#0F172A]'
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
          <div className="w-full max-w-[420px] bg-white border-[4px] border-[#0F172A] rounded-2xl p-4 sm:p-5 text-center shadow-[8px_8px_0px_#0F172A] mt-2 animate-in fade-in relative z-10">
            <div className="text-3xl mb-1">{winner === mySlot ? '🏆' : '💥'}</div>
            <h3 className="text-base font-black text-[#0F172A] uppercase tracking-wider mb-1">
              {winner === mySlot ? 'NAVAL VICTORY!' : 'FLEET DESTROYED'}
            </h3>
            <p className="text-xs font-bold text-[#0F172A]/70 mb-3">
              {winner === mySlot
                ? `You sank all 5 of ${opponentName}'s ships!`
                : `${opponentName} sank your entire fleet!`}
            </p>

            <button
              onClick={handleRequestRematch}
              disabled={rematchState === 'requesting'}
              className="w-full py-3 px-4 rounded-xl bg-[#A3E635] text-[#0F172A] font-black text-xs uppercase tracking-wider border-[3px] border-[#0F172A] shadow-[4px_4px_0_#0F172A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <RotateCcw size={14} strokeWidth={3} />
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

      {/* Info Button - Bottom Left */}
      <button
        onClick={() => setShowInfo(true)}
        className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-white border-[3px] border-[#0F172A] flex items-center justify-center shadow-[4px_4px_0_#0F172A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#0F172A] transition-all cursor-pointer"
        aria-label="How to play"
      >
        <span className="font-black text-2xl text-[#0F172A]">?</span>
      </button>

      {/* Info Modal */}
      {showInfo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F172A]/70 backdrop-blur-sm p-4">
          <div className="bg-white border-[4px] border-[#0F172A] p-6 rounded-xl shadow-[8px_8px_0_#0F172A] max-w-sm w-full relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-[#EC4899] border-[3px] border-[#0F172A] rounded-full flex items-center justify-center text-white font-black hover:bg-red-500 shadow-[2px_2px_0_#0F172A] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
              aria-label="Close"
            >
              X
            </button>
            <h3 className="font-black text-xl uppercase mb-3 text-[#0F172A]">How to Play</h3>
            <p className="text-sm font-medium text-[#0F172A]/80 leading-relaxed mb-3">
              Deploy your fleet of 5 ships onto the 10x10 grid. Once the game starts, take turns guessing the coordinates of your opponent&apos;s hidden ships.
            </p>
            <p className="text-sm font-medium text-[#0F172A]/80 leading-relaxed">
              A 💥 indicates a hit, and an X indicates a miss. Sink all 5 of their ships before they sink yours to win!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
