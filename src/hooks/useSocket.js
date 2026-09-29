import { useState, useEffect, useCallback } from 'react';
import { socketService } from '@/services/socket';
import { getClientId, saveActiveRoomCode } from '@/utils/clientStorage';

export function useSocket() {
  // FIX: use useState with an initializer so clientId is available on first render
  // and triggers a re-render when React needs it. useRef didn't cause re-renders.
  const [clientId] = useState(() => getClientId());

  const [presence, setPresence] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [serverConnection, setServerConnection] = useState('disconnected');

  useEffect(() => {
    socketService.connect(clientId);

    socketService.setHandlers({
      onPresenceUpdate: setPresence,
      onConnectionStatus: setServerConnection,
    });

    return () => {
      socketService.disconnect();
    };
  }, [clientId]);

  const joinRoom = useCallback(async (roomCode) => {
    setIsConnecting(true);

    return new Promise((resolve) => {
      socketService.joinRoom({ code: roomCode }, (response) => {
        setIsConnecting(false);
        if (response.ok) {
          saveActiveRoomCode(roomCode);
          setPresence(response.presence);
          // FIX: also return activeGame so App can navigate to game screen on rejoin
          resolve({
            ok: true,
            presence: response.presence,
            activeGame: response.activeGame || null,
          });
        } else {
          resolve({ ok: false, error: response.error });
        }
      });
    });
  }, []);

  const createAndJoinRoom = useCallback(async () => {
    setIsConnecting(true);

    try {
      // Use a relative URL so Vite's dev-server proxy forwards this to
      // localhost:5000 — this is what makes it work through the ngrok tunnel.
      // In production, the frontend and backend share the same origin anyway.
      const res = await fetch('/api/room', {
        method: 'POST',
      });
      const data = await res.json();

      if (res.ok && data.code) {
        return joinRoom(data.code);
      }
      setIsConnecting(false);
      return { ok: false, error: 'create_failed' };
    } catch {
      setIsConnecting(false);
      return { ok: false, error: 'network_error' };
    }
  }, [joinRoom]);

  const leaveRoom = useCallback((roomCode) => {
    socketService.leaveRoom({ code: roomCode, clientId });
    saveActiveRoomCode(null);
    setPresence(null);
  }, [clientId]);

  return {
    clientId,
    presence,
    isConnecting,
    serverConnection,
    joinRoom,
    createAndJoinRoom,
    leaveRoom,
  };
}