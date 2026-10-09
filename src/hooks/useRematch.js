import { useState, useEffect } from 'react';

export function useRematch(socket, roomCode, onRematchAccepted) {
  // null | 'requesting' | 'incoming'
  const [rematchState, setRematchState] = useState(null);

  useEffect(() => {
    if (!socket) return;

    const handleRematchRequested = () => {
      setRematchState(prev => (prev === 'requesting' ? 'requesting' : 'incoming'));
    };

    const handleRematchAccepted = (data) => {
      setRematchState(null);
      if (onRematchAccepted) {
        onRematchAccepted(data);
      }
    };

    socket.on('rematch_requested', handleRematchRequested);
    socket.on('rematch_accepted', handleRematchAccepted);

    return () => {
      socket.off('rematch_requested', handleRematchRequested);
      socket.off('rematch_accepted', handleRematchAccepted);
    };
  }, [socket, onRematchAccepted]);

  const requestRematch = () => {
    setRematchState('requesting');
    socket.emit('request_rematch', { code: roomCode });
  };

  const acceptRematch = () => {
    // Emitting request_rematch a second time will make the server count = 2, triggering auto-accept
    socket.emit('request_rematch', { code: roomCode });
  };

  return {
    rematchState,
    requestRematch,
    acceptRematch,
  };
}
