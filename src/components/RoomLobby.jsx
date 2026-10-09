import React, { useState, useEffect, useRef } from 'react';
import { Copy, Check, X, UserMinus, WifiOff, Volume2, VolumeX, Sparkles, Flag, HeartHandshake, Share2, Play, Gamepad2, History, Hourglass, Zap, Users, Trophy, Star, Settings, LogOut, MessageCircle, Send } from 'lucide-react';
import WaitingBlob from '@/components/WaitingBlob';
import { gameAudio } from '@/utils/gameAudio';
import GameCardArt, { TangCardArt } from '@/components/GameThumbnails';
import { SettingsModal } from '@/components/SettingsModal';

export default function RoomLobby({ roomCode, presence, clientId, mySlot, onLeave, onStartGame, socket }) {
  const [copied, setCopied] = useState(false);
  const [muted, setMuted] = useState(() => gameAudio.isMuted());
  const [activeTab, setActiveTab] = useState('games'); // 'games' | 'rounds'
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'turns' | 'race' | 'together'
  const [matchHistory, setMatchHistory] = useState([]);
  const [scoreboard, setScoreboard] = useState([]);
  const [showSlidingModal, setShowSlidingModal] = useState(false);
  
  const [waitingAlert, setWaitingAlert] = useState(false);
  const [partnerExitAlert, setPartnerExitAlert] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Chat States
  const [chatMessages, setChatMessages] = useState([]);
  const [isChatDrawerOpen, setIsChatDrawerOpen] = useState(false);
  const [p1ChatBubble, setP1ChatBubble] = useState(null);
  const [p2ChatBubble, setP2ChatBubble] = useState(null);
  const [chatInput, setChatInput] = useState('');
  
  // Refs for auto-hiding speech bubbles
  const p1BubbleTimer = useRef(null);
  const p2BubbleTimer = useRef(null);
  const chatScrollRef = useRef(null);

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
    
    const handleIncomingChat = ({ text, fromName }) => {
      if (!text) return;
      
      const isFromMe = fromName === myName;
      
      setChatMessages(prev => [...prev, { text, fromName, id: Date.now() }]);
      
      // Auto-scroll to bottom if drawer is open
      if (isChatDrawerOpen) {
        setTimeout(() => {
          chatScrollRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
      
      // Pop a speech bubble if drawer is NOT open
      if (!isChatDrawerOpen) {
        gameAudio.playClick?.(); // Optional subtle sound
        
        if (fromName === p1Name) {
          setP1ChatBubble(text);
          if (p1BubbleTimer.current) clearTimeout(p1BubbleTimer.current);
          p1BubbleTimer.current = setTimeout(() => setP1ChatBubble(null), 4000);
        } else if (fromName === p2Name) {
          setP2ChatBubble(text);
          if (p2BubbleTimer.current) clearTimeout(p2BubbleTimer.current);
          p2BubbleTimer.current = setTimeout(() => setP2ChatBubble(null), 4000);
        }
      }
    };

    socket.on('partner_left_room', handlePartnerLeftRoom);
    socket.on('game_chat', handleIncomingChat);
    
    return () => {
      socket.off('partner_left_room', handlePartnerLeftRoom);
      socket.off('game_chat', handleIncomingChat);
      if (p1BubbleTimer.current) clearTimeout(p1BubbleTimer.current);
      if (p2BubbleTimer.current) clearTimeout(p2BubbleTimer.current);
    };
  }, [socket, partnerName, myName, p1Name, p2Name, isChatDrawerOpen]);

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
  
  const handleSendChat = (e) => {
    e.preventDefault();
    const trimmed = chatInput.trim().slice(0, 160);
    if (!trimmed || !socket || !roomCode) return;
    
    socket.emit('game_chat', { code: roomCode, text: trimmed });
    
    // Optimistically add our own message to the chat
    setChatMessages(prev => [...prev, { text: trimmed, fromName: myName, id: Date.now() }]);
    setChatInput('');
    
    // Auto-scroll
    setTimeout(() => {
      chatScrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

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

      who_knows_better: 'Who Knows Who Better?',
    };
    return gameMap[gameType] || gameType;
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-dvh w-full bg-bg text-headline font-space select-none flex flex-col items-center">
      {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Responsive Container Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
      <div className="w-full max-w-[500px] md:max-w-[840px] lg:max-w-[1080px] flex flex-col px-4 sm:px-6 py-5 pb-16">

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Top Header: ROOM Capsule & Utility Controls Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        <header className="w-full flex items-center justify-between mb-5 pt-1">
          {/* Left: Tilted Sticker Pill for Room Code */}
          <div className="flex items-center gap-2.5">
            <button
              id="btn-lobby-copy"
              type="button"
              onClick={handleCopy}
              className="bg-cream border-[2px] border-ink rounded-[6px] px-[14px] py-[6px] flex items-center justify-center gap-2 shadow-[3px_3px_0_var(--cream)] transform -rotate-[3deg] -skew-x-[1.67deg] transition-all duration-100 motion-reduce:transition-none hover:scale-105 cursor-pointer font-rubik"
              title="Copy room code"
              aria-label="Copy room code"
            >
              <span
                id="lobby-room-code"
                className="font-black uppercase text-ink [font-size:clamp(12px,3.73vw,15px)] tracking-[0.55px] leading-[14px] pt-[2px]"
              >
                {roomCode}
              </span>
              {copied ? (
                <Check className="w-[14px] h-[14px] text-ink stroke-[2.3px] shrink-0" />
              ) : (
                <Copy className="w-[14px] h-[14px] text-ink stroke-[2.3px] shrink-0" />
              )}
            </button>
            {copied && (
              <span className="text-[11px] text-[#38BDF8] font-space font-bold animate-in fade-in select-none">
                Copied!
              </span>
            )}
          </div>

          {/* Right: Circular Neo-Brutalist Controls */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={handleToggleMute}
              className="w-[44px] h-[44px] rounded-full bg-yellow border-[3px] border-ink flex items-center justify-center shadow-[3px_3px_0_var(--cream)] transition-all duration-100 ease-out motion-reduce:transition-none hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_var(--cream)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[0px_0px_0_var(--cream)] focus-visible:outline focus-visible:outline-3 focus-visible:outline-yellow focus-visible:outline-offset-3"
              title={muted ? 'Unmute sounds' : 'Mute sounds'}
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            >
              {muted ? (
                <VolumeX className="w-[22px] h-[22px] text-ink stroke-[2.3px] stroke-current" />
              ) : (
                <Volume2 className="w-[22px] h-[22px] text-ink stroke-[2.3px] stroke-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.pop();
                setIsSettingsOpen(true);
              }}
              className="w-[44px] h-[44px] rounded-full bg-pink border-[3px] border-ink flex items-center justify-center shadow-[3px_3px_0_var(--cream)] transition-all duration-100 ease-out motion-reduce:transition-none hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_var(--cream)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[0px_0px_0_var(--cream)] focus-visible:outline focus-visible:outline-3 focus-visible:outline-pink focus-visible:outline-offset-3"
              title="Settings"
              aria-label="Settings"
            >
              <Settings className="w-[22px] h-[22px] text-ink stroke-[2.3px] stroke-current" />
            </button>

            <button
              id="btn-lobby-leave"
              type="button"
              onClick={() => {
                gameAudio.pop();
                onLeave();
              }}
              className="w-[44px] h-[44px] rounded-full bg-coral border-[3px] border-ink flex items-center justify-center shadow-[3px_3px_0_var(--cream)] transition-all duration-100 ease-out motion-reduce:transition-none hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_var(--cream)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[0px_0px_0_var(--cream)] focus-visible:outline focus-visible:outline-3 focus-visible:outline-coral focus-visible:outline-offset-3"
              title="Leave room"
              aria-label="Leave room"
            >
              <LogOut className="w-[22px] h-[22px] text-ink stroke-[2.3px] stroke-current translate-x-[-1px]" />
            </button>
          </div>
        </header>

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Mascot Presence Stage Card (The Illuminated Duo Stage) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        <section className="w-full bg-cream bg-[radial-gradient(#D6CFC3_2px,transparent_2px)] [background-size:18px_18px] border-[3px] border-ink rounded-[18px] p-5 sm:p-6 flex flex-col items-center justify-center mb-8 shadow-[8px_8px_0_var(--pink)] relative overflow-hidden">

          {/* Partner Left / Disconnected Notification Pill */}
          {partnerExitAlert && !isPartnerPresent && (
            <div className="mb-4 w-full flex justify-center animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="inline-flex items-center gap-2.5 pl-3 pr-2 py-1 rounded-full bg-blackbar border-[2px] border-ink shadow-[3px_3px_0_var(--ink)]">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                    partnerExitAlert.type === 'disconnected'
                      ? 'bg-yellow text-ink border-[2px] border-ink shadow-[2px_2px_0_var(--ink)]'
                      : 'bg-coral text-ink border-[2px] border-ink shadow-[2px_2px_0_var(--ink)]'
                  }`}
                >
                  {partnerExitAlert.type === 'disconnected' ? (
                    <WifiOff size={11} strokeWidth={2.4} />
                  ) : (
                    <UserMinus size={11} strokeWidth={2.4} />
                  )}
                </div>

                <span className="text-[12px] font-space text-headline/80 font-normal truncate">
                  <strong className="text-headline font-semibold">{partnerExitAlert.name}</strong>{' '}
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
          <div className="flex items-end justify-center relative w-full gap-2.5 sm:gap-4 mb-4 mt-2">
            {/* Solid Neo-Brutalist Heart Sticker */}
            <div className="absolute top-0.5 left-1/2 -translate-x-1/2 z-20 animate-float-heart pointer-events-none drop-shadow-[2px_2px_0_var(--ink)]">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
                  fill="var(--yellow)"
                  stroke="var(--ink)"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Left Slot: Slot 1 (Red Creature - Solid if present, Dashed if waiting) */}
            <div className="flex flex-col items-center relative">
              {isSlot1Active ? (
                <>
                  <img
                    src="/red-octopus.svg"
                    alt={slot1Name}
                    draggable={false}
                    className="w-[124px] sm:w-[138px] h-auto object-contain transform rotate-[6deg] origin-bottom-right"
                    style={{ filter: "drop-shadow(2.5px 0 0 var(--ink)) drop-shadow(-2.5px 0 0 var(--ink)) drop-shadow(0 2.5px 0 var(--ink)) drop-shadow(0 -2.5px 0 var(--ink))" }}
                  />
                  {p1ChatBubble && (
                    <div className="absolute bottom-[95%] left-1/4 z-30 animate-in zoom-in duration-200 origin-bottom-left">
                      <div className="relative bg-white border-[3px] border-ink rounded-[16px] px-3.5 py-1.5 shadow-[4px_4px_0_var(--ink)] w-max max-w-[180px] cursor-pointer" onClick={() => setIsChatDrawerOpen(true)}>
                        <p className="font-space font-bold text-xs text-ink leading-tight truncate relative z-10">{p1ChatBubble}</p>
                        {/* Tail */}
                        <div className="absolute -bottom-[7px] left-5 w-3.5 h-3.5 bg-white border-b-[3px] border-r-[3px] border-ink rotate-45 rounded-[2px]" />
                      </div>
                    </div>
                  )}
                  <span className="font-rubik font-black uppercase text-[15px] sm:text-[16px] text-ink -mt-1 truncate max-w-[100px] text-center">
                    {slot1Name}
                  </span>
                </>
              ) : (
                <>
                  <WaitingBlob
                    color="red"
                    className="w-[120px] sm:w-[132px] h-auto object-contain transform rotate-[6deg] origin-bottom-right animate-radar-pulse"
                  />
                  <span className="font-rubik font-black uppercase text-[15px] sm:text-[16px] text-ink/40 -mt-1 animate-pulse">
                    Waiting...
                  </span>
                </>
              )}
            </div>

            {/* Right Slot: Slot 2 (Pink Creature - Solid if present, Dashed if waiting) */}
            <div className="flex flex-col items-center relative">
              {isSlot2Active ? (
                <>
                  <img
                    src="/pink-octopus.svg"
                    alt={slot2Name}
                    draggable={false}
                    className="w-[120px] sm:w-[134px] h-auto object-contain transform -rotate-[6deg] origin-bottom-left"
                    style={{ filter: "drop-shadow(2.5px 0 0 var(--ink)) drop-shadow(-2.5px 0 0 var(--ink)) drop-shadow(0 2.5px 0 var(--ink)) drop-shadow(0 -2.5px 0 var(--ink))" }}
                  />
                  {p2ChatBubble && (
                    <div className="absolute bottom-[95%] right-1/4 z-30 animate-in zoom-in duration-200 origin-bottom-right">
                      <div className="relative bg-white border-[3px] border-ink rounded-[16px] px-3.5 py-1.5 shadow-[4px_4px_0_var(--ink)] w-max max-w-[180px] cursor-pointer" onClick={() => setIsChatDrawerOpen(true)}>
                        <p className="font-space font-bold text-xs text-ink leading-tight truncate relative z-10">{p2ChatBubble}</p>
                        {/* Tail */}
                        <div className="absolute -bottom-[7px] right-5 w-3.5 h-3.5 bg-white border-b-[3px] border-r-[3px] border-ink rotate-45 rounded-[2px]" />
                      </div>
                    </div>
                  )}
                  <span className="font-rubik font-black uppercase text-[15px] sm:text-[16px] text-ink -mt-1 truncate max-w-[100px] text-center">
                    {slot2Name}
                  </span>
                </>
              ) : (
                <>
                  <WaitingBlob
                    color="pink"
                    className="w-[120px] sm:w-[132px] h-auto object-contain transform -rotate-[6deg] origin-bottom-left animate-radar-pulse"
                  />
                  <span className="font-rubik font-black uppercase text-[15px] sm:text-[16px] text-ink/40 -mt-1 animate-pulse">
                    Waiting...
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Headline & Subtitle */}
          <div className="text-center bg-cream border-[3px] border-ink px-4 sm:px-8 py-2.5 sm:py-3 rounded-[12px] shadow-[4px_4px_0_var(--ink)] z-10 relative mt-2 mx-2">
            {!isPartnerPresent ? (
              <>
                <h1 className="text-[23px] sm:text-[27px] font-black text-ink leading-tight tracking-tight uppercase font-rubik">
                  Waiting for your person
                </h1>
                <p className="font-space font-semibold text-[14px] sm:text-[15px] text-ink mt-1 uppercase">
                  {partnerExitAlert?.type === 'left'
                    ? 'Share your room code to invite a partner!'
                    : 'Pick any game below or share your room code to start.'}
                </p>

                {/* Modern Flat-3D Tactile Share Button */}
                <div className="mt-3.5 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="btn-tactile-coral px-4 py-2 text-xs font-space font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-[3px_3px_0_var(--ink)] border-[2px] border-ink rounded-[8px]"
                  >
                    <Share2 size={14} className="stroke-[2.5px]" />
                    <span>Invite Partner ({roomCode})</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <h1 className="text-[23px] sm:text-[27px] font-black text-ink leading-tight tracking-tight uppercase font-rubik">
                  You&apos;re both here
                </h1>
                <p className="font-space text-[14px] sm:text-[15px] flex items-center justify-center mt-1">
                  <span className="text-ink font-semibold tracking-wide uppercase">Both players connected and ready to play</span>
                </p>
              </>
            )}
          </div>

          {/* Gentle Inline Alert when clicking a game while waiting */}
          {waitingAlert && (
            <div className="mt-3.5 px-4 py-2 rounded-[6px] bg-yellow border-[2px] border-ink flex items-center gap-2 text-xs font-space text-ink font-bold animate-in fade-in slide-in-from-top-1 shadow-[2px_2px_0_var(--ink)]">
              <span className="w-2 h-2 rounded-full bg-coral border border-ink shadow-[1px_1px_0_var(--ink)] shrink-0" />
              <span>Share room code <strong className="text-coral font-black">{roomCode}</strong> with your partner to start playing!</span>
            </div>
          )}
        </section>

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Navigation Tabs: Games vs Our rounds Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        <div className="w-full flex items-center justify-start gap-3 sm:gap-4 mb-6 pt-2">
          <button
            type="button"
            onClick={() => {
              gameAudio.pop();
              setActiveTab('games');
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border-[3px] font-rubik font-black uppercase text-[14px] sm:text-[15px] transition-all duration-200 ${
              activeTab === 'games'
                ? 'bg-yellow text-ink border-ink shadow-[3px_3px_0_var(--pink)] -translate-y-1'
                : 'bg-[#191919] text-white/60 border-ink shadow-[3px_3px_0_rgba(255,255,255,0.15)] hover:text-white hover:-translate-y-1 hover:shadow-[5px_5px_0_rgba(255,255,255,0.15)]'
            }`}
          >
            <Gamepad2 size={18} strokeWidth={2.5} /> Games
          </button>
          
          <button
            type="button"
            onClick={() => {
              gameAudio.pop();
              setActiveTab('rounds');
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border-[3px] font-rubik font-black uppercase text-[14px] sm:text-[15px] transition-all duration-200 ${
              activeTab === 'rounds'
                ? 'bg-brand-blue text-ink border-ink shadow-[3px_3px_0_var(--yellow)] -translate-y-1'
                : 'bg-[#191919] text-white/60 border-[3px] border-ink shadow-[3px_3px_0_rgba(255,255,255,0.15)] hover:-translate-y-1 hover:shadow-[5px_5px_0_rgba(255,255,255,0.15)] hover:text-white'
            }`}
          >
            <History size={18} strokeWidth={2.5} /> Scoreboard
          </button>
        </div>

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Games Tab Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        {activeTab === 'games' && (
          <div className="w-full flex flex-col">
            {/* Glossy Jelly Category Buttons */}
            <div className="w-full flex overflow-x-auto [&::-webkit-scrollbar]:hidden snap-x snap-mandatory sm:flex-wrap sm:justify-start gap-2.5 sm:gap-3.5 pb-2 mb-4 pt-1">
              {[
                { id: 'all', label: 'All Games', icon: <Gamepad2 size={14} />, activeClass: 'bg-coral text-ink shadow-[3px_3px_0_var(--yellow)] -translate-y-1 border-ink' },
                { id: 'turns', label: 'Take turns', icon: <Hourglass size={14} />, activeClass: 'bg-yellow text-ink shadow-[3px_3px_0_var(--pink)] -translate-y-1 border-ink' },
                { id: 'race', label: 'Race', icon: <Zap size={14} />, activeClass: 'bg-cream text-ink shadow-[3px_3px_0_var(--coral)] -translate-y-1 border-ink' },
                { id: 'together', label: 'Together', icon: <Users size={14} />, activeClass: 'bg-pink text-ink shadow-[3px_3px_0_var(--yellow)] -translate-y-1 border-ink' },
              ].map((cat) => {
                const isActive = activeFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      gameAudio.pop();
                      setActiveFilter(cat.id);
                    }}
                    className={`flex shrink-0 snap-start items-center justify-center gap-2 px-4 py-2 rounded-xl border-[3px] font-rubik font-black uppercase text-[12px] sm:text-[13px] transition-all duration-200 cursor-pointer ${isActive ? cat.activeClass : 'bg-[#191919] text-white/60 border-ink shadow-[3px_3px_0_rgba(255,255,255,0.15)] hover:text-white hover:-translate-y-[2px] hover:shadow-[5px_5px_0_rgba(255,255,255,0.15)]'}`}
                  >
                    <span className="text-[14px] leading-none">{cat.icon}</span>
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Collectible Game Cards Catalog (Grid: 1 col mobile, 2 col tablet, 3 col desktop) */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {filteredGames.map((game, i) => {
                const buttonBg = 'bg-yellow';
                return (
                  <div
                    key={game.id}
                    id={`btn-game-${game.id}`}
                    onMouseEnter={() => gameAudio.hover()}
                    onClick={() => handleGameClick(game.id)}
                    className="group relative flex flex-col bg-white border-[3px] border-ink rounded-[16px] shadow-[4px_4px_0_var(--cream)] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[6px_6px_0_var(--cream)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_var(--cream)] transition-all duration-100 ease-out cursor-pointer select-none overflow-hidden"
                  >
                    <div className="flex items-center px-3 pt-3 pb-2">
                      <span className="font-rubik font-black uppercase text-[17px] text-ink leading-tight tracking-[0.3px]">
                        {game.name}
                      </span>
                    </div>
                    
                    <div className="px-2">
                      <TangCardArt gameId={game.id} className="!shadow-none" />
                    </div>
                    
                    <div className="px-3 pt-2.5 pb-2.5 mt-auto flex items-center justify-between w-full gap-2">
                      <div className="font-space font-semibold text-ink leading-tight flex-1 min-w-0 pr-2">
                        {(() => {
                          const tagsMap = {
                            'connect4': ['STRATEGY', '5 MINS'],
                            'bomb_party': ['FAST', 'CHAOTIC'],
                            'memory': ['MEMORY', 'FOCUS'],
                            'battleship': ['TACTICAL', '10 MINS'],
                            'tictactoe': ['QUICK', 'CLASSIC'],
                            'sliding': ['PUZZLE', 'CO-OP'],
                            'chess': ['CLASSIC', 'DEEP FOCUS'],
                            'checkers': ['STRATEGY', '5 MINS'],
                            'sudoku': ['LOGIC', 'INTENSE'],
                            'mini_sudoku': ['QUICK', 'BITE-SIZED'],
                            'dots_and_boxes': ['TACTICAL', '5 MINS'],
                            'this_or_that': ['FUN', 'COUPLES'],
                            'who_knows_better': ['TRIVIA', 'COUPLES']
                          };
                          const tags = tagsMap[game.id] || ['NEW'];
                          return (
                            <span className="flex flex-wrap gap-1.5">
                              {tags.map((tag, idx) => (
                                <span key={idx} className="font-space font-bold text-[10px] sm:text-[10.5px] uppercase tracking-wider text-ink bg-white border-[2px] border-ink rounded-[4px] px-1.5 py-0.5 shadow-[1px_1px_0_var(--ink)]">
                                  {tag}
                                </span>
                              ))}
                            </span>
                          );
                        })()}
                      </div>
                      <div className={`shrink-0 ${buttonBg} border-[2.5px] border-ink rounded-[8px] px-2.5 py-1 flex items-center justify-center gap-1 shadow-[2px_2px_0_var(--ink)] group-active:translate-y-[1px] group-active:translate-x-[1px] group-active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer`}>
                        <Play size={12} fill="currentColor" className="text-ink" />
                        <span className="font-rubik font-black uppercase text-[12px] sm:text-[13px] text-ink drop-shadow-[1px_1px_0_var(--cream)] tracking-[0.5px]">Play</span>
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
            <div className="w-full flex flex-col space-y-8">
              {matchHistory.length === 0 ? (
                <div className="w-full rounded-[20px] bg-cream border-[4px] border-ink p-10 text-center flex flex-col items-center shadow-[8px_8px_0_var(--cream)] transform -rotate-1">
                  <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                    <Trophy size={26} className="text-[#A0A4A8]" />
                  </div>
                  <h3 className="font-rubik font-black uppercase text-[20px] text-ink mb-1">No rounds played yet</h3>
                  <p className="font-space font-semibold text-[14px] text-ink/70 max-w-[280px]">
                    Pick any game above and start playing. Your scores and history will show up right here!
                  </p>
                </div>
              ) : (
                <>
                  {/* Scoreboard Summary */}
                  <div className="w-full flex flex-col">
                    <h3 className="font-rubik font-black uppercase text-[20px] text-white drop-shadow-[2px_2px_0_var(--blue)] mb-4">
                      Scores by Game
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {scoreboard.filter((g) => g.totalMatches > 0).map((game) => (
                        <div
                          key={game.gameType}
                          className="rounded-[16px] bg-white border-[3px] border-ink p-0 overflow-hidden shadow-[4px_4px_0_var(--cream)] hover:-translate-y-[2px] hover:-translate-x-[2px] hover:shadow-[6px_6px_0_var(--cream)] transition-all flex flex-col"
                        >
                          {/* Header (Game Name) */}
                          <div className="bg-yellow border-b-[3px] border-ink px-4 py-2 flex justify-between items-center">
                            <span className="font-rubik font-black uppercase text-[15px] text-ink leading-tight">{getGameName(game.gameType)}</span>
                            <span className="font-space font-bold text-[10px] bg-white border-[2px] border-ink rounded-full px-2 py-0.5 whitespace-nowrap text-ink">
                              {game.totalMatches} MATCH{game.totalMatches !== 1 ? 'ES' : ''}
                            </span>
                          </div>
  
                          {/* Body (Scores) */}
                          <div className="p-4 flex justify-between items-center bg-cream flex-1">
                            {game.gameType === 'sliding_coop' || game.gameType === 'this_or_that' ? (
                               <div className="w-full flex items-center justify-center gap-2 text-[14px] font-space font-black uppercase tracking-wider text-ink bg-pink border-[2px] border-ink rounded-[8px] px-3 py-2 shadow-[2px_2px_0_var(--ink)]">
                                 <Sparkles size={16} />
                                 <span>{game.coopWins || 0} COMPLETED TOGETHER</span>
                               </div>
                            ) : (
                              <div className="flex items-center gap-3 w-full justify-center">
                                {/* P1 Score */}
                                <div className="flex flex-col items-center">
                                  <span className="font-space font-bold text-[12px] uppercase text-ink mb-1.5">{p1Name}</span>
                                  <div className="bg-white border-[2.5px] border-ink rounded-[8px] px-4 py-1.5 shadow-[3px_3px_0_var(--ink)] flex items-center justify-center min-w-[50px]">
                                    <span className="font-rubik font-black text-3xl text-coral leading-none">{game.p1Wins}</span>
                                  </div>
                                </div>
                                
                                <span className="font-rubik font-black text-ink/40 text-[16px] px-1 mt-6">VS</span>
                                
                                {/* P2 Score */}
                                <div className="flex flex-col items-center">
                                  <span className="font-space font-bold text-[12px] uppercase text-ink mb-1.5">{p2Name}</span>
                                  <div className="bg-white border-[2.5px] border-ink rounded-[8px] px-4 py-1.5 shadow-[3px_3px_0_var(--ink)] flex items-center justify-center min-w-[50px]">
                                    <span className="font-rubik font-black text-3xl text-brand-blue leading-none">{game.p2Wins}</span>
                                  </div>
                                </div>
                                
                                {game.draws > 0 && (
                                  <div className="flex flex-col items-center ml-2 border-l-2 border-ink/10 pl-3">
                                    <span className="font-space font-bold text-[10px] uppercase text-ink/60 mb-1.5">DRAWS</span>
                                    <div className="bg-white border-[2px] border-ink/40 rounded-[6px] px-2 py-1 flex items-center justify-center min-w-[32px]">
                                      <span className="font-rubik font-black text-lg text-ink/60 leading-none">{game.draws}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
  
                  {/* Match History List */}
                  <div className="w-full flex flex-col mt-4">
                    <h3 className="font-rubik font-black uppercase text-[20px] text-white drop-shadow-[2px_2px_0_var(--coral)] mb-4">
                      Recent Rounds
                    </h3>
                    <div className="w-full bg-cream border-[3px] border-ink rounded-[16px] shadow-[4px_4px_0_var(--cream)] overflow-hidden flex flex-col max-h-[400px] overflow-y-auto custom-scrollbar">
                      {matchHistory.slice().reverse().map((match, idx) => {
                         let winnerText = '';
                         let avatarColor = 'bg-ink/10';
                         let avatarInitial = '?';
                         
                         if (match.winner === 'draw') {
                           winnerText = 'Match ended in a draw';
                           avatarColor = 'bg-white';
                           avatarInitial = '-';
                         } else if (match.winner === 'coop') {
                           winnerText = 'Completed together';
                           avatarColor = 'bg-pink';
                           avatarInitial = '★';
                         } else if (match.winner === 'p1') {
                           winnerText = `${p1Name} won`;
                           avatarColor = 'bg-coral';
                           avatarInitial = p1Name.charAt(0).toUpperCase();
                         } else {
                           winnerText = `${p2Name} won`;
                           avatarColor = 'bg-brand-blue';
                           avatarInitial = p2Name.charAt(0).toUpperCase();
                         }
                         
                         return (
                          <div
                            key={idx}
                            className="flex items-center justify-between py-4 px-4 border-b-[2px] border-ink/20 last:border-b-0 hover:bg-white transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              {/* Winner Avatar/Badge */}
                              <div className={`shrink-0 w-9 h-9 rounded-full border-[2.5px] border-ink flex items-center justify-center font-rubik font-black text-[15px] text-ink ${avatarColor}`}>
                                 {avatarInitial}
                              </div>
                              
                              {/* Game & Details */}
                              <div className="flex flex-col">
                                 <span className="font-rubik font-black uppercase text-[15px] text-ink leading-tight">{getGameName(match.gameType)}</span>
                                 <span className="font-space font-bold text-[12px] text-ink/70 capitalize">{winnerText}</span>
                              </div>
                            </div>
  
                            {/* Timestamp */}
                            <span className="shrink-0 font-space font-bold text-[11px] text-ink/50 ml-2">
                              {formatTimestamp(match.timestamp)}
                            </span>
                          </div>
                        );
                      })}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-xl bg-cream border-[4px] border-ink p-6 shadow-[8px_8px_0_var(--ink)] font-rubik relative">
            <button
              type="button"
              onClick={() => setShowSlidingModal(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-coral shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer z-10"
              aria-label="Close"
            >
              X
            </button>
            
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">🧩</span>
              <h3 className="font-black uppercase text-2xl text-ink tracking-tight">Sliding Puzzle</h3>
            </div>

            <p className="text-sm font-bold text-ink/80 mb-6 leading-relaxed">
              Choose how you and your partner want to play:
            </p>

            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setShowSlidingModal(false);
                  onStartGame('sliding_race');
                }}
                className="w-full text-left rounded-xl border-[3px] border-ink bg-cream hover:bg-yellow p-4 shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-yellow border-2 border-ink text-ink shadow-[2px_2px_0_var(--ink)] group-hover:bg-cream">
                    <Flag size={20} strokeWidth={3} />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-ink uppercase tracking-tight leading-none mb-1">
                      Race Mode
                    </h4>
                    <span className="inline-block text-[10px] text-ink font-black uppercase tracking-widest bg-yellow border-2 border-ink px-1.5 py-0.5 rounded shadow-[1px_1px_0_var(--ink)] group-hover:bg-cream">Competitive</span>
                  </div>
                </div>
                <p className="text-xs font-bold text-ink/80">
                  Both get the same puzzle on separate boards. Solve yours first to win!
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowSlidingModal(false);
                  onStartGame('sliding_coop');
                }}
                className="w-full text-left rounded-xl border-[3px] border-ink bg-cream hover:bg-brand-pink p-4 shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-pink border-2 border-ink text-white shadow-[2px_2px_0_var(--ink)] group-hover:bg-cream group-hover:text-ink">
                    <HeartHandshake size={20} strokeWidth={3} />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-ink uppercase tracking-tight leading-none mb-1 group-hover:text-white">
                      Co-op Mode
                    </h4>
                    <span className="inline-block text-[10px] text-white font-black uppercase tracking-widest bg-brand-pink border-2 border-ink px-1.5 py-0.5 rounded shadow-[1px_1px_0_var(--ink)] group-hover:bg-cream group-hover:text-ink">Collaborative</span>
                  </div>
                </div>
                <p className="text-xs font-bold text-ink/80 group-hover:text-white/90">
                  Share one board in real-time. Slide tiles together to complete the image!
                </p>
              </button>
            </div>
          </div>
        </div>
      )}


      {/* --- Settings Modal --- */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        isHost={effectiveMySlot === 'p1'} 
      />

      {/* --- Lobby Chat Drawer & FAB --- */}
      {/* FAB */}
      <button
        onClick={() => {
          setIsChatDrawerOpen(true);
          setTimeout(() => chatScrollRef.current?.scrollIntoView({ behavior: 'auto' }), 100);
        }}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 bg-yellow border-[3px] border-ink rounded-full shadow-[4px_4px_0_var(--ink)] flex items-center justify-center hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-1 active:shadow-[2px_2px_0_var(--ink)] transition-all pointer-events-auto cursor-pointer"
      >
        <MessageCircle size={28} className="text-ink stroke-[2.5px]" />
      </button>

      {/* Drawer */}
      {isChatDrawerOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end pointer-events-none">
          <div 
            className="absolute inset-0 bg-ink/60 backdrop-blur-[4px] pointer-events-auto animate-fade-in-backdrop"
            onClick={() => setIsChatDrawerOpen(false)}
          />
          
          <div className="relative w-full h-[65vh] max-h-[600px] bg-white border-t-[4px] border-ink rounded-t-[24px] shadow-[0_-8px_0_rgba(0,0,0,0.1)] flex flex-col pointer-events-auto animate-slide-up-modal">
            <div className="flex items-center justify-between p-4 border-b-[4px] border-ink bg-yellow rounded-t-[20px]">
              <div className="flex items-center gap-2">
                <MessageCircle size={20} className="stroke-[2.5px] text-ink" />
                <h3 className="font-rubik font-black text-lg text-ink uppercase tracking-wide">Lobby Chat</h3>
              </div>
              <button onClick={() => setIsChatDrawerOpen(false)} className="bg-coral border-[2px] border-ink rounded-full p-1 shadow-[2px_2px_0_var(--ink)] hover:-translate-y-0.5 active:translate-y-0.5 transition-all cursor-pointer">
                <X size={18} className="stroke-[3px] text-ink" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 font-space bg-cream">
              {chatMessages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-ink/40">
                  <MessageCircle size={32} className="mb-2 opacity-20" />
                  <p className="font-bold uppercase text-sm">Say hi!</p>
                </div>
              ) : (
                chatMessages.map(msg => (
                  <div key={msg.id} className={`flex w-full ${msg.fromName === myName ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2 border-[3px] border-ink shadow-[3px_3px_0_var(--ink)] ${msg.fromName === myName ? 'bg-yellow rounded-tr-sm' : 'bg-white rounded-tl-sm'}`}>
                      <span className="text-[10px] font-bold uppercase text-ink/40 block mb-0.5">{msg.fromName}</span>
                      <p className="text-sm font-semibold text-ink break-words">{msg.text}</p>
                    </div>
                  </div>
                ))
              )}
              <div ref={chatScrollRef} />
            </div>
            
            <form onSubmit={handleSendChat} className="p-4 border-t-[4px] border-ink bg-white flex gap-2">
              <input 
                type="text" 
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="Type a message..."
                maxLength={160}
                className="flex-1 bg-white border-[3px] border-ink rounded-xl px-4 py-2 font-space font-semibold text-ink focus:outline-none focus:bg-cream shadow-[inset_2px_2px_0_rgba(0,0,0,0.05)] placeholder-ink/40"
              />
              <button 
                type="submit" 
                disabled={!chatInput.trim()}
                className="bg-yellow border-[3px] border-ink rounded-xl px-4 flex items-center justify-center shadow-[3px_3px_0_var(--ink)] disabled:opacity-50 hover:-translate-y-1 active:translate-y-0 transition-all cursor-pointer"
              >
                <Send size={18} className="stroke-[2.5px] text-ink" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


