import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Home from '@/components/Home';
import CreateRoom from '@/components/CreateRoom';
import EnterRoom from '@/components/EnterRoom';
import RoomLobby from '@/components/RoomLobby';
import GameContainer from '@/components/GameContainer';
import InstallBanner from '@/components/InstallBanner';
import { useSocket } from '@/hooks/useSocket';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import {
  getActiveRoomCode,
  saveActiveRoomCode,
  getActiveGameType,
  saveActiveGameType,
  incrementPwaUsageCount,
} from '@/utils/clientStorage';
import { socketService } from '@/services/socket';

export default function App() {
  const [screen, setScreen] = useState('home'); // 'home'|'create'|'enter'|'lobby'|'game'
  const [currentRoomCode, setCurrentRoomCode] = useState(null);
  const [activeGameType, setActiveGameType] = useState(null);
  const [initialGameState, setInitialGameState] = useState(null);
  const [deepLinkCode, setDeepLinkCode] = useState('');

  const {
    presence,
    serverConnection,
    joinRoom,
    createAndJoinRoom,
    leaveRoom,
    clientId,
  } = useSocket();

  const { canShowBanner, isIos, triggerInstall, dismissBanner } = usePwaInstall();

  // Handle Deep Links (Invite URLs)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get('join');
    if (joinCode) {
      window.history.replaceState({}, document.title, window.location.pathname);
      setDeepLinkCode(joinCode.toUpperCase().slice(0, 6));
      setScreen('enter');
    }
  }, []);

  // On mount, check if user has an active room and auto-rejoin
  useEffect(() => {
    const savedRoom = getActiveRoomCode();
    if (savedRoom && serverConnection === 'connected') {
      console.log('[App] Auto-rejoining saved room:', savedRoom);
      setCurrentRoomCode(savedRoom);
      joinRoom(savedRoom).then((result) => {
        if (result.ok) {
          // Only auto-rejoin the game if the player intentionally entered it
          // (i.e. they refreshed mid-game, not after clicking "Back to Lobby")
          const savedGameType = getActiveGameType();
          if (result.activeGame?.gameType && savedGameType === result.activeGame.gameType) {
            setActiveGameType(result.activeGame.gameType);
            setInitialGameState(result.activeGame.gameState || null);
            setScreen('game');
          } else {
            setScreen('lobby');
          }
        } else {
          console.warn('[App] Failed to auto-rejoin:', result.error);
          saveActiveRoomCode(null);
          setCurrentRoomCode(null);
          setScreen('home');
        }
      });
    }
  }, [serverConnection, joinRoom]);

  // ─── Navigation Handlers ──────────────────────────────────────────────────

  const handleCreateRoom = async () => {
    setScreen('create');
    const result = await createAndJoinRoom();
    if (result.ok && result.presence) {
      setCurrentRoomCode(result.presence.code);
      // Increment usage count so the install banner becomes eligible
      incrementPwaUsageCount();
      window.dispatchEvent(new Event('pwa-usage-incremented'));
      // Stay on 'create' screen to show the code before continuing
    } else {
      alert('Failed to create room. Please try again.');
      setScreen('home');
    }
  };

  const handleContinueToLobby = () => {
    setScreen('lobby');
  };

  const handleEnterRoom = () => {
    setScreen('enter');
  };

  const handleJoinRoom = async (code) => {
    const result = await joinRoom(code);
    if (result.ok) {
      setCurrentRoomCode(code);
      // Increment usage count so the install banner becomes eligible
      incrementPwaUsageCount();
      window.dispatchEvent(new Event('pwa-usage-incremented'));
      const savedGameType = getActiveGameType();
      if (result.activeGame?.gameType && savedGameType === result.activeGame.gameType) {
        setActiveGameType(result.activeGame.gameType);
        setInitialGameState(result.activeGame.gameState || null);
        setScreen('game');
      } else {
        setScreen('lobby');
      }
    }
    return result;
  };

  const handleLeaveRoom = () => {
    if (currentRoomCode) {
      leaveRoom(currentRoomCode);
    }
    setCurrentRoomCode(null);
    saveActiveRoomCode(null);
    setActiveGameType(null);
    setInitialGameState(null);
    setScreen('home');
  };

  const handleBackToHome = () => {
    setInitialGameState(null);
    setScreen('home');
  };

  const handleStartGame = (gameType) => {
    saveActiveGameType(gameType); // Remember the player intentionally entered this game
    setActiveGameType(gameType);
    setInitialGameState(null);
    setScreen('game');
  };

  const handleExitGame = () => {
    saveActiveGameType(null); // Clear so refresh doesn't re-enter the game
    setActiveGameType(null);
    setInitialGameState(null);
    if (socketService.socket && currentRoomCode) {
      socketService.socket.emit('leave_game', { code: currentRoomCode });
    }
    setScreen('lobby');
  };

  // Sync players into the game if partner starts it
  useEffect(() => {
    const socket = socketService.socket;
    if (!socket) return;
    
    const onGameStarted = ({ gameType, gameState }) => {
      if (screen === 'lobby') {
        console.log('[App] Partner started game:', gameType, gameState);
        saveActiveGameType(gameType);
        setActiveGameType(gameType);
        setInitialGameState(gameState || null);
        setScreen('game');
      }
    };

    socket.on('game_started', onGameStarted);
    return () => socket.off('game_started', onGameStarted);
  }, [screen]);


  // ─── Derived State ────────────────────────────────────────────────────────

  // FIX: guard against null presence/clientId (race on first render)
  const mySlot = !presence || !clientId
    ? null
    : presence?.p1?.clientId === clientId ? 'p1' : 'p2';

  // Show a banner when socket is not connected (except on home screen and game screen, which has its own floating indicator)
  const showConnectionBanner = screen !== 'home' && screen !== 'game' && serverConnection !== 'connected';

  // ─── Render ───────────────────────────────────────────────────────────────

  // Home screen — render with optional install banner
  const getScreenComponent = () => {
    switch (screen) {
      case 'home':
        return (
          <>
            <Home onCreateRoom={handleCreateRoom} onEnterRoom={handleEnterRoom} />
            {canShowBanner && (
              <InstallBanner
                isIos={isIos}
                onInstall={triggerInstall}
                onDismiss={dismissBanner}
              />
            )}
          </>
        );
      case 'create':
        return (
          <CreateRoom
            roomCode={currentRoomCode}
            onContinue={handleContinueToLobby}
            onBack={handleLeaveRoom}
          />
        );
      case 'enter':
        return (
          <EnterRoom
            initialCode={deepLinkCode}
            onJoin={handleJoinRoom}
            onBack={handleBackToHome}
          />
        );
      case 'lobby':
        return (
          <RoomLobby
            roomCode={currentRoomCode}
            presence={presence}
            clientId={clientId}
            mySlot={mySlot}
            socket={socketService.socket}
            onLeave={handleLeaveRoom}
            onStartGame={handleStartGame}
          />
        );
      case 'game':
        return (
          <GameContainer
            gameType={activeGameType}
            roomCode={currentRoomCode}
            mySlot={mySlot}
            clientId={clientId}
            presence={presence}
            socket={socketService.socket}
            onExit={handleExitGame}
            initialGameState={initialGameState}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      {/* Connection status banner — fixed overlay, shown when socket is not connected */}
      {showConnectionBanner && (
        <div
          className="fixed top-0 left-0 right-0 z-[100] flex items-center justify-center py-1.5 text-xs font-mono font-semibold"
          style={{
            backgroundColor: serverConnection === 'reconnecting' ? '#78350f' : '#7f1d1d',
            color: '#fef3c7',
          }}
        >
          {serverConnection === 'reconnecting'
            ? '⟳  Reconnecting to server...'
            : '✕  Disconnected — check your connection'}
        </div>
      )}
      
      <AnimatePresence mode="wait">
        <motion.div
          key={screen}
          initial={{ opacity: 0, scale: 0.98, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 1.02, y: -15 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="w-full h-full"
        >
          {getScreenComponent()}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
