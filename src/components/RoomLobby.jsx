import React, { useState, useEffect } from 'react';
import { Copy, Check, X, UserMinus, WifiOff, Volume2, VolumeX, Sparkles, Flag, HeartHandshake, Share2, Play, Gamepad2, History, Hourglass, Zap, Users, Trophy, Star } from 'lucide-react';
import WaitingBlob from '@/components/WaitingBlob';
import { gameAudio } from '@/utils/gameAudio';
import GameCardArt, { TangCardArt } from '@/components/GameThumbnails';

export default function RoomLobby({ roomCode, presence, clientId, mySlot, onLeave, onStartGame, socket }) {
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => gameAudio.isMuted());
  const [activeTab, setActiveTab] = useState('games'); // 'games' | 'rounds'
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'turns' | 'race' | 'together'
  const [matchHistory, setMatchHistory] = useState([]);
  const [scoreboard, setScoreboard] = useState([]);
  const [showSlidingModal, setShowSlidingModal] = useState(false);
  const [showMinesweeperModal, setShowMinesweeperModal] = useState(false);
  const [waitingAlert, setWaitingAlert] = useState(false);
  const [partnerExitAlert, setPartnerExitAlert] = useState(null);

  const handleCopy = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      gameAudio.copy();
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = gameAudio.toggleMute();
    setMuted(nextMuted);
  };

  // Derive my slot and partner's slot accurately
  const effectiveMySlot = mySlot || (clientId && presence?.p1?.clientId === clientId ? 'p1' : (clientId && presence?.p2?.clientId === clientId ? 'p2' : 'p1'));
  const myPresence = effectiveMySlot === 'p1' ? presence?.p1 : presence?.p2;
  const partnerPresence = effectiveMySlot === 'p1' ? presence?.p2 : presence?.p1;

  // Partner is only present if they exist AND are actively connected
  const isPartnerPresent = Boolean(partnerPresence && partnerPresence.connected);

  const myName = myPresence?.name?.trim() || (effectiveMySlot === 'p1' ? 'Player 1' : 'Player 2');
  const partnerName = partnerPresence?.name?.trim() || (effectiveMySlot === 'p1' ? 'Player 2' : 'Player 1');

  // Slot 1 (Red) and Slot 2 (Pink) presence
  const isSlot1Active = effectiveMySlot === 'p1' ? true : Boolean(presence?.p1 && presence.p1.connected);
  const isSlot2Active = effectiveMySlot === 'p2' ? true : Boolean(presence?.p2 && presence.p2.connected);

  // Both slot names for paired and individual view
  const slot1Name = presence?.p1?.name?.trim() || (effectiveMySlot === 'p1' ? myName : 'Player 1');
  const slot2Name = presence?.p2?.name?.trim() || (effectiveMySlot === 'p2' ? myName : 'Player 2');

  const p1Name = slot1Name;
  const p2Name = slot2Name;

  // Listen for real-time departure events from server
  useEffect(() => {
    if (!socket) return;

    const handlePartnerLeftRoom = ({ reason, name }) => {
      console.log('[RoomLobby] Partner departure event:', reason, name);
      setPartnerExitAlert({
        type: reason || 'left',
        name: name || partnerName || 'Your partner',
      });
    };

    socket.on('partner_left_room', handlePartnerLeftRoom);
    return () => socket.off('partner_left_room', handlePartnerLeftRoom);
  }, [socket, partnerName]);

  // Clear departure alert once partner connects or reconnects
  useEffect(() => {
    if (isPartnerPresent) {
      setPartnerExitAlert(null);
    }
  }, [isPartnerPresent]);

  // Auto-dismiss departure alert gracefully after 6 seconds
  useEffect(() => {
    if (!partnerExitAlert) return;
    const timer = setTimeout(() => {
      setPartnerExitAlert(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [partnerExitAlert]);

  // Phase 3: Sonar Audio integration
  useEffect(() => {
    if (!isPartnerPresent && !muted) {
      gameAudio.startSonar();
    } else {
      gameAudio.stopSonar();
    }

    // Cleanup when component unmounts
    return () => {
      gameAudio.stopSonar();
    };
  }, [isPartnerPresent, muted]);

  // Master Games List with Categories and Editorial Copy
  const games = [
    {
      id: 'connect4',
      name: 'Connect 4',
      category: 'turns',
      categoryLabel: 'Take turns',
      description: 'Drop discs & line up 4 in a row before your person.',
    },
    {
      id: 'bomb_party',
      name: 'Bomb Party',
      category: 'race',
      categoryLabel: 'Race',
      description: 'Type words fast before the ticking bomb explodes!',
    },
    {
      id: 'wordle',
      name: 'Wordle Duel',
      category: 'race',
      categoryLabel: 'Race',
      description: 'Race head-to-head to crack the secret 5-letter word.',
    },
    {
      id: 'memory',
      name: 'Memory Race',
      category: 'race',
      categoryLabel: 'Race',
      description: 'Test your recall and match hidden couples pairs.',
    },
    {
      id: 'battleship',
      name: 'Battleship',
      category: 'turns',
      categoryLabel: 'Take turns',
      description: 'Secret naval grid tactics, radar sweeps & direct hits.',
    },
    {
      id: 'tictactoe',
      name: 'Tic-Tac-Toe',
      category: 'turns',
      categoryLabel: 'Take turns',
      description: 'The timeless quick duel of glowing neon Xs & Os.',
    },
    {
      id: 'sliding',
      name: 'Sliding Puzzle',
      category: 'together',
      categoryLabel: 'Together',
      description: 'Slide beveled tiles together or race to assemble.',
    },
    {
      id: 'minesweeper',
      name: 'Minesweeper',
      category: 'together',
      categoryLabel: 'Together',
      description: 'Clear safe tiles cooperatively or duel turn-by-turn.',
    },
    {
      id: 'chess',
      name: 'Chess',
      category: 'turns',
      categoryLabel: 'Take turns',
      description: 'Tactical carved mastery on a beveled golden board.',
    },
    {
      id: 'checkers',
      name: 'Checkers',
      category: 'turns',
      categoryLabel: 'Take turns',
      description: 'Jump, capture and crown your pieces across the board.',
    },
    {
      id: 'sudoku',
      name: 'Sudoku Race',
      category: 'race',
      categoryLabel: 'Race',
      description: 'High-speed sprint to conquer the 9x9 number grid.',
    },
    {
      id: 'mini_sudoku',
      name: 'Mini Sudoku',
      category: 'race',
      categoryLabel: 'Race',
      description: 'Snappy 6x6 candy puzzle sprint for fast thinkers.',
    },
    {
      id: 'dots_and_boxes',
      name: 'Dots & Boxes',
      category: 'turns',
      categoryLabel: 'Take turns',
      description: 'Claim grid lines and lock down illuminated boxes.',
    },
    {
      id: 'this_or_that',
      name: 'This or That',
      category: 'together',
      categoryLabel: 'Together',
      description: 'Pick sides on quirky dilemmas and see what matches!',
    },
    {
      id: 'who_knows_better',
      name: 'Who Knows Who Better?',
      category: 'together',
      categoryLabel: 'Together',
      description: 'Secret telepathic questions and predictions revealed.',
    },
  ];

  const categoryCounts = {
    all: games.length,
    turns: games.filter((g) => g.category === 'turns').length,
    race: games.filter((g) => g.category === 'race').length,
    together: games.filter((g) => g.category === 'together').length,
  };

  const filteredGames = games.filter((g) => {
    if (activeFilter === 'all') return true;
    return g.category === activeFilter;
  });

  const handleGameClick = (gameId) => {
    if (!isPartnerPresent) {
      gameAudio.pop();
      setWaitingAlert(true);
      setTimeout(() => setWaitingAlert(false), 3000);
      return;
    }

    gameAudio.launch();

    if (gameId === 'sliding') {
      setShowSlidingModal(true);
      return;
    }
    if (gameId === 'minesweeper') {
      setShowMinesweeperModal(true);
      return;
    }
    onStartGame(gameId);
  };

  // Load match history and scoreboard
  useEffect(() => {
    if (!socket || !roomCode) return;

    socket.emit('get_match_history', { code: roomCode }, (response) => {
      if (response.ok) {
        setMatchHistory(response.history || []);
        setScoreboard(response.scoreboard || []);
      }
    });

    const onGameEnded = () => {
      socket.emit('get_match_history', { code: roomCode }, (response) => {
        if (response.ok) {
          setMatchHistory(response.history || []);
          setScoreboard(response.scoreboard || []);
        }
      });
    };

    socket.on('game_ended', onGameEnded);
    return () => socket.off('game_ended', onGameEnded);
  }, [socket, roomCode]);

  const getGameName = (gameType) => {
    const gameMap = {
      tictactoe: 'Tic-Tac-Toe',
      connect4: 'Connect 4',
      dots_and_boxes: 'Dots & Boxes',
      minesweeper_turn: 'Minesweeper (Turn-Based)',
      minesweeper_coop: 'Minesweeper (Co-op)',
      minesweeper: 'Minesweeper',
      chess: 'Chess',
      checkers: 'Checkers',
      sudoku: 'Sudoku Race',
      mini_sudoku: 'Mini Sudoku',
      memory: 'Memory Race',
      sliding_race: 'Sliding Puzzle (Race)',
      sliding_coop: 'Sliding Puzzle (Co-op)',
      sliding: 'Sliding Puzzle',
      this_or_that: 'This or That',
      bomb_party: 'Bomb Party',
      battleship: 'Battleship',
      wordle: 'Wordle Duel',
      who_knows_better: 'Who Knows Who Better?',
    };
    return gameMap[gameType] || gameType;
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-dvh w-full bg-[#0B0E10] text-[#EEEEEE] font-space select-none flex flex-col items-center">
      {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Responsive Container Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
      <div className="w-full max-w-[500px] md:max-w-[840px] lg:max-w-[1080px] flex flex-col px-4 sm:px-6 py-5 pb-16">

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Top Header: ROOM Capsule & Utility Controls Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        <header className="w-full flex items-center justify-between mb-5 pt-1">
          {/* Left: Cosmic Stardust Room Code Capsule (Ref 3) */}
          <div className="flex items-center gap-2.5">
            <span className="font-space text-xs uppercase tracking-wider text-[#A0A4A8] font-bold select-none hidden sm:inline">
              ROOM
            </span>
            <button
              id="btn-lobby-copy"
              type="button"
              onClick={handleCopy}
              className="btn-tactile-dark group h-8 px-3 flex items-center gap-2 cursor-pointer"
              title="Copy room code"
              aria-label="Copy room code"
            >
              <span
                id="lobby-room-code"
                className="font-mono text-[13.5px] font-black text-[#FC4F49] tracking-[0.14em] drop-shadow-[0_0_6px_rgba(252,79,73,0.6)]"
              >
                {roomCode}
              </span>
              {copied ? (
                <Check size={13} className="text-[#38BDF8]" />
              ) : (
                <Copy size={13} className="text-white/70 group-hover:text-white transition-colors" />
              )}
            </button>
            {copied && (
              <span className="text-[11px] text-[#38BDF8] font-space font-bold animate-in fade-in select-none">
                Copied!
              </span>
            )}
          </div>

          {/* Right: Sound Toggle + Leave in Sleek Tactile Dark Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleMute}
              className="btn-tactile-dark w-8 h-8 rounded-[8px] text-[#A0A4A8] hover:text-white cursor-pointer"
              title={muted ? 'Unmute sounds' : 'Mute sounds'}
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <button
              id="btn-lobby-leave"
              type="button"
              onClick={() => {
                gameAudio.pop();
                onLeave();
              }}
              className="btn-tactile-dark h-8 px-3 text-xs font-space font-bold uppercase tracking-wider text-[#A0A4A8] hover:text-[#FC4F49] cursor-pointer"
              aria-label="Leave room"
            >
              Leave
            </button>
          </div>
        </header>

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Mascot Presence Stage Card (The Illuminated Duo Stage) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        <section className="w-full bg-gradient-to-b from-[#1C1F25] to-[#131518] border border-white/10 rounded-[18px] p-5 sm:p-6 flex flex-col items-center justify-center mb-6 shadow-[0_8px_20px_rgba(0,0,0,0.5)] relative overflow-hidden">
          {/* Subtle top spotlight glow */}
          <div className="absolute -top-12 inset-x-0 h-28 bg-gradient-to-b from-[#FC4F49]/10 via-transparent to-transparent pointer-events-none" />

          {/* Partner Left / Disconnected Notification Pill */}
          {partnerExitAlert && !isPartnerPresent && (
            <div className="mb-4 w-full flex justify-center animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="inline-flex items-center gap-2.5 pl-3 pr-2 py-1 rounded-full bg-[#202327] border border-white/15 shadow-md">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                    partnerExitAlert.type === 'disconnected'
                      ? 'bg-[#F6D56A]/20 text-[#F6D56A] border border-[#F6D56A]/40'
                      : 'bg-[#FC4F49]/20 text-[#FC4F49] border border-[#FC4F49]/40'
                  }`}
                >
                  {partnerExitAlert.type === 'disconnected' ? (
                    <WifiOff size={11} strokeWidth={2.4} />
                  ) : (
                    <UserMinus size={11} strokeWidth={2.4} />
                  )}
                </div>

                <span className="text-[12px] font-space text-[#C4C4C4] font-normal truncate">
                  <strong className="text-white font-semibold">{partnerExitAlert.name}</strong>{' '}
                  {partnerExitAlert.type === 'disconnected' ? 'disconnected' : 'left the room'}
                </span>

                <button
                  type="button"
                  onClick={() => setPartnerExitAlert(null)}
                  className="text-white/40 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10 cursor-pointer ml-0.5 shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          )}

          {/* Blobs Row with snug cuddle proximity */}
          <div className="flex items-end justify-center relative w-full gap-2.5 sm:gap-4 mb-3">
            {/* Golden Floating Heart in the Center */}
            <div className="absolute top-0.5 left-1/2 -translate-x-1/2 z-20 animate-float-heart pointer-events-none">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="drop-shadow-[0_0_14px_rgba(246,213,106,0.9)]"
              >
                <path
                  d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
                  fill="#F6D56A"
                />
              </svg>
            </div>

            {/* Left Slot: Slot 1 (Red Creature - Solid if present, Dashed if waiting) */}
            <div className="flex flex-col items-center">
              {isSlot1Active ? (
                <>
                  <img
                    src="/red-octopus.svg"
                    alt={slot1Name}
                    draggable={false}
                    className="w-[104px] sm:w-[118px] h-auto object-contain transform rotate-[6deg] origin-bottom-right drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
                  />
                  <span className="font-space font-black text-[13px] sm:text-[14px] text-white/95 mt-1.5 truncate max-w-[100px] text-center">
                    {slot1Name}
                  </span>
                </>
              ) : (
                <>
                  <WaitingBlob
                    color="red"
                    className="w-[100px] sm:w-[112px] h-auto object-contain transform rotate-[6deg] origin-bottom-right animate-radar-pulse"
                  />
                  <span className="font-space font-medium text-[13px] sm:text-[14px] text-[#A0A4A8] mt-1.5 animate-pulse">
                    Waiting...
                  </span>
                </>
              )}
            </div>

            {/* Right Slot: Slot 2 (Pink Creature - Solid if present, Dashed if waiting) */}
            <div className="flex flex-col items-center">
              {isSlot2Active ? (
                <>
                  <img
                    src="/pink-octopus.svg"
                    alt={slot2Name}
                    draggable={false}
                    className="w-[100px] sm:w-[114px] h-auto object-contain transform -rotate-[6deg] origin-bottom-left drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
                  />
                  <span className="font-space font-black text-[13px] sm:text-[14px] text-white/95 mt-1.5 truncate max-w-[100px] text-center">
                    {slot2Name}
                  </span>
                </>
              ) : (
                <>
                  <WaitingBlob
                    color="pink"
                    className="w-[100px] sm:w-[112px] h-auto object-contain transform -rotate-[6deg] origin-bottom-left animate-radar-pulse"
                  />
                  <span className="font-space font-medium text-[13px] sm:text-[14px] text-[#A0A4A8] mt-1.5 animate-pulse">
                    Waiting...
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Headline & Subtitle */}
          <div className="text-center font-baloo px-2">
            {!isPartnerPresent ? (
              <>
                <h1 className="text-[23px] sm:text-[27px] font-black text-white leading-tight tracking-tight">
                  Waiting for your person
                </h1>
                <p className="font-space text-[13px] sm:text-[14px] text-[#C4C4C4] mt-1">
                  {partnerExitAlert?.type === 'left'
                    ? 'Share your room code to invite a partner!'
                    : 'Pick any game below or share your room code to start.'}
                </p>

                {/* Modern Flat-3D Tactile Share Button */}
                <div className="mt-3.5 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="btn-tactile-coral px-4 py-2 text-xs font-space font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-md"
                  >
                    <Share2 size={14} />
                    <span>Invite Partner ({roomCode})</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <h1 className="text-[23px] sm:text-[27px] font-black text-white leading-tight tracking-tight">
                  You're both here
                </h1>
                <p className="font-space text-[13px] sm:text-[14px] mt-1 flex items-center justify-center">
                  <span className="text-[#38BDF8] drop-shadow-[0_0_8px_rgba(56,189,248,0.4)] font-bold tracking-wide">Both players connected and ready to play</span>
                </p>
              </>
            )}
          </div>

          {/* Gentle Inline Alert when clicking a game while waiting */}
          {waitingAlert && (
            <div className="mt-3.5 px-4 py-2 rounded-[10px] bg-[#1A1C1E] border border-[#FC4F49]/50 flex items-center gap-2 text-xs font-space text-[#FC4F49] animate-in fade-in slide-in-from-top-1 shadow-md">
              <span className="w-2 h-2 rounded-full bg-[#FC4F49] shadow-[0_0_6px_#FC4F49] shrink-0" />
              <span>Share room code <strong>{roomCode}</strong> with your partner to start playing!</span>
            </div>
          )}
        </section>

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Navigation Tabs: Games vs Our rounds Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        <div className="w-full flex items-center justify-between border-b border-[#22252A] pb-3 mb-5">
          <div className="mode-switch-track">
            <button
              type="button"
              onClick={() => {
                gameAudio.pop();
                setActiveTab('games');
              }}
              className={`mode-switch-btn ${activeTab === 'games' ? 'mode-switch-active' : ''}`}
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap"><Gamepad2 size={16} /> Games</span>
            </button>
            <button
              type="button"
              onClick={() => {
                gameAudio.pop();
                setActiveTab('rounds');
              }}
              className={`mode-switch-btn ${activeTab === 'rounds' ? 'mode-switch-active' : ''}`}
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap"><History size={16} /> Scoreboard</span>
            </button>
          </div>
        </div>

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Games Tab Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        {activeTab === 'games' && (
          <div className="w-full flex flex-col">
            {/* Glossy Jelly Category Buttons */}
            <div className="w-full grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-start gap-2.5 sm:gap-3.5 pb-4 mb-5 pt-1">
              {[
                { id: 'all', label: 'All Games', icon: <Gamepad2 size={14} />, activeClass: 'keycap-cat-active-coral', badgeBg: 'bg-white/20 text-white' },
                { id: 'turns', label: 'Take turns', icon: <Hourglass size={14} />, activeClass: 'keycap-cat-active-gold', badgeBg: 'bg-black/20 text-[#16181B]' },
                { id: 'race', label: 'Race', icon: <Zap size={14} />, activeClass: 'keycap-cat-active-cyan', badgeBg: 'bg-black/20 text-[#081524]' },
                { id: 'together', label: 'Together', icon: <Users size={14} />, activeClass: 'keycap-cat-active-pink', badgeBg: 'bg-black/20 text-[#1C0C15]' },
              ].map((cat) => {
                const isActive = activeFilter === cat.id;
                const count = categoryCounts[cat.id] || 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      gameAudio.pop();
                      setActiveFilter(cat.id);
                    }}
                    className={`keycap-cat w-full sm:w-auto justify-center ${isActive ? cat.activeClass : 'keycap-cat-inactive'}`}
                  >
                    <span className="text-[14px] leading-none">{cat.icon}</span>
                    <span>{cat.label}</span>
                    <span className={`keycap-count ${isActive ? cat.badgeBg : 'bg-white/10 text-[#A0A4A8]'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Collectible Game Cards Catalog (Grid: 1 col mobile, 2 col tablet, 3 col desktop) */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {filteredGames.map((game) => {
                return (
                  <div
                    key={game.id}
                    id={`btn-game-${game.id}`}
                    onMouseEnter={() => gameAudio.hover()}
                    onClick={() => handleGameClick(game.id)}
                    className="tang-card group"
                  >
                    <div className="tang-card-header">
                      <span className="tang-card-title">{game.name}</span>
                    </div>
                    
                    <TangCardArt gameId={game.id} />
                    
                    <div className="tang-card-info">
                      <p className="tang-card-desc">
                        {game.description}
                      </p>
                    </div>

                    <div className="tang-card-footer">
                      <div className="btn-gel-play">
                        <Play size={14} fill="currentColor" />
                        <span>Play</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Our Rounds Tab (Scoreboard & Match History) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        {activeTab === 'rounds' && (
          <div className="w-full flex flex-col space-y-6">
            {matchHistory.length === 0 ? (
              <div className="w-full rounded-[16px] bg-[#16181B] border border-[#343434] p-10 text-center flex flex-col items-center shadow-lg">
                <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                  <Trophy size={26} className="text-[#A0A4A8]" />
                </div>
                <h3 className="font-baloo font-bold text-[18px] text-white mb-1">No rounds played yet</h3>
                <p className="font-space text-[13px] text-[#A0A4A8] max-w-[280px]">
                  Pick any game above and start playing. Your scores and history will show up right here!
                </p>
              </div>
            ) : (
              <>
                {/* Scoreboard Summary */}
                <div className="w-full flex flex-col">
                  <h3 className="text-xs uppercase tracking-wider text-[#A0A4A8] font-bold mb-3 font-space">
                    Scores by Game
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {scoreboard.filter((g) => g.totalMatches > 0).map((game) => (
                      <div
                        key={game.gameType}
                        className="rounded-[12px] bg-[#16181B] border border-[#343434] p-3.5 flex items-center justify-between shadow-sm"
                      >
                        <div className="flex flex-col">
                          <span className="font-baloo font-bold text-base text-white">{getGameName(game.gameType)}</span>
                          <span className="text-[11px] text-[#A0A4A8] font-space">
                            {game.totalMatches} {game.totalMatches === 1 ? 'match' : 'matches'}
                          </span>
                        </div>

                        {game.gameType === 'sliding_coop' || game.gameType === 'this_or_that' ? (
                          <div className="flex items-center gap-1.5 text-xs font-space font-semibold text-[#FC4F49]">
                            <Sparkles size={14} />
                            <span>{game.coopWins || 0} Solved Together</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 text-xs font-space font-medium">
                            <span className="text-[#FC4F49] font-bold">{p1Name}: {game.p1Wins}</span>
                            <span className="text-white/20">|</span>
                            <span className="text-[#38BDF8] font-bold">{p2Name}: {game.p2Wins}</span>
                            {game.draws > 0 && (
                              <>
                                <span className="text-white/20">|</span>
                                <span className="text-[#A0A4A8]">Draws: {game.draws}</span>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Match History List */}
                <div className="w-full flex flex-col">
                  <h3 className="text-xs uppercase tracking-wider text-[#A0A4A8] font-bold mb-3 font-space">
                    Recent Rounds
                  </h3>
                  <div className="flex flex-col gap-2.5 max-h-80 overflow-y-auto pr-1">
                    {matchHistory.slice().reverse().map((match, idx) => (
                      <div
                        key={idx}
                        className="rounded-[10px] bg-[#16181B] border border-[#2B2E33] p-3 flex items-center justify-between text-xs font-space shadow-sm"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{getGameName(match.gameType)}</span>
                          <span className="text-white/30">Ã¢â‚¬Â¢</span>
                          <span
                            className={
                              match.winner === 'draw'
                                ? 'text-white/60'
                                : match.winner === 'coop'
                                ? 'text-[#FC4F49]'
                                : match.winner === 'p1'
                                ? 'text-[#FC4F49] font-semibold'
                                : 'text-[#38BDF8] font-semibold'
                            }
                          >
                            {match.winner === 'draw'
                              ? 'Draw'
                              : match.winner === 'coop'
                              ? 'Completed together Ã°Å¸â€™â€¢'
                              : `${match.winner === 'p1' ? p1Name : p2Name} won`}
                          </span>
                        </div>
                        <span className="text-[11px] text-white/40">{formatTimestamp(match.timestamp)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

      </div>

      {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Mode Selection Modals Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
      {/* Sliding Puzzle Mode Modal */}
      {showSlidingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-[18px] bg-[#16181B] border-2 border-[#343434] p-5 shadow-2xl font-space">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#2B2E33]">
              <div className="flex items-center gap-2">
                <span className="text-2xl">Ã°Å¸Â§Â©</span>
                <h3 className="font-baloo text-xl font-bold text-white">Sliding Puzzle Mode</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSlidingModal(false)}
                className="text-white/40 hover:text-white transition-colors p-1 cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-[#A0A4A8] mb-4">
              Choose how you and your partner want to play:
            </p>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setShowSlidingModal(false);
                  onStartGame('sliding_race');
                }}
                className="w-full text-left rounded-[12px] border-2 border-[#343434] bg-[#1E2125] hover:border-[#FC4F49] p-4 transition-all arcade-cartridge cursor-pointer group"
              >
                <div className="flex items-center gap-3 mb-1">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FC4F49]/15 text-[#FC4F49]">
                    <Flag size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white group-hover:text-[#FC4F49] transition-colors">
                      Race Mode
                    </h4>
                    <span className="text-[10px] text-[#FC4F49] font-bold uppercase tracking-wider">Competitive</span>
                  </div>
                </div>
                <p className="text-xs text-[#A0A4A8] pl-12">
                  Both get the same puzzle on separate boards. Solve yours first to win!
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowSlidingModal(false);
                  onStartGame('sliding_coop');
                }}
                className="w-full text-left rounded-[12px] border-2 border-[#343434] bg-[#1E2125] hover:border-[#E395B7] p-4 transition-all arcade-cartridge cursor-pointer group"
              >
                <div className="flex items-center gap-3 mb-1">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E395B7]/15 text-[#E395B7]">
                    <HeartHandshake size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white group-hover:text-[#E395B7] transition-colors">
                      Co-op Mode
                    </h4>
                    <span className="text-[10px] text-[#E395B7] font-bold uppercase tracking-wider">Collaborative</span>
                  </div>
                </div>
                <p className="text-xs text-[#A0A4A8] pl-12">
                  Share one board in real-time. Slide tiles together to complete the image!
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Minesweeper Mode Modal */}
      {showMinesweeperModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-[18px] bg-[#16181B] border-2 border-[#343434] p-5 shadow-2xl font-space">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#2B2E33]">
              <div className="flex items-center gap-2">
                <span className="text-2xl">Ã°Å¸â€™Â£</span>
                <h3 className="font-baloo text-xl font-bold text-white">Minesweeper Mode</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMinesweeperModal(false)}
                className="text-white/40 hover:text-white transition-colors p-1 cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-[#A0A4A8] mb-4">
              Choose how you and your partner want to play (10x10 grid, 15 mines):
            </p>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setShowMinesweeperModal(false);
                  onStartGame('minesweeper_turn');
                }}
                className="w-full text-left rounded-[12px] border-2 border-[#343434] bg-[#1E2125] hover:border-[#FC4F49] p-4 transition-all arcade-cartridge cursor-pointer group"
              >
                <div className="flex items-center gap-3 mb-1">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FC4F49]/15 text-[#FC4F49]">
                    <Flag size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white group-hover:text-[#FC4F49] transition-colors">
                      Turn-Based Duel
                    </h4>
                    <span className="text-[10px] text-[#FC4F49] font-bold uppercase tracking-wider">Competitive</span>
                  </div>
                </div>
                <p className="text-xs text-[#A0A4A8] pl-12">
                  Alternate turns revealing tiles. If you hit a mine, you lose and your partner wins!
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMinesweeperModal(false);
                  onStartGame('minesweeper_coop');
                }}
                className="w-full text-left rounded-[12px] border-2 border-[#343434] bg-[#1E2125] hover:border-[#E395B7] p-4 transition-all arcade-cartridge cursor-pointer group"
              >
                <div className="flex items-center gap-3 mb-1">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E395B7]/15 text-[#E395B7]">
                    <HeartHandshake size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white group-hover:text-[#E395B7] transition-colors">
                      Co-op Mode
                    </h4>
                    <span className="text-[10px] text-[#E395B7] font-bold uppercase tracking-wider">Collaborative</span>
                  </div>
                </div>
                <p className="text-xs text-[#A0A4A8] pl-12">
                  Share one board in real-time. Tap together to clear all safe tiles without tripping any mines!
                </p>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


