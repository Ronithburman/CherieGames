import { io } from 'socket.io-client';
import { getActiveRoomCode, getPlayerName } from '@/utils/clientStorage';

// In development (npm run dev), connect to the same origin so Vite's proxy
// forwards /socket.io/* to localhost:5000 — this means the Socket.io
// connection also works through the ngrok tunnel.
// In production, set VITE_SOCKET_URL if the API lives on a different origin.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

class SocketService {
  constructor() {
    this.socket = null;
    this.clientId = null;
    this.roomPresenceCallback = null;
    this.connectionStatusCallback = null;
  }

  connect(clientId) {
    if (this.socket) return;
    this.clientId = clientId;

    this.socket = io(SOCKET_URL, {
      query: { clientId },
      transports: ['websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });

    this._setupHandlers();
    console.log(`[SocketService] Initializing: clientId=${clientId}, url=${SOCKET_URL || window.location.origin}`);
  }

  _setupHandlers() {
    this.socket.on('connect', () => {
      console.log(`[SocketService] Connected: socketId=${this.socket.id}`);
      this._updateConnectionStatus('connected');

      // FIX: Auto-rejoin the previously active room on reconnect so the socket
      // is added back to the socket.io channel and can receive broadcasts.
      // The server's addOrReconnectParticipant will mark the participant as connected.
      const savedRoom = getActiveRoomCode();
      if (savedRoom && this.clientId) {
        console.log(`[SocketService] Auto-rejoining room after reconnect: ${savedRoom}`);
        this.socket.emit('join_room', { code: savedRoom, clientId: this.clientId, name: getPlayerName() }, (response) => {
          if (response?.ok) {
            console.log('[SocketService] Auto-rejoin successful.');
            if (this.roomPresenceCallback && response.presence) {
              this.roomPresenceCallback(response.presence);
            }
          } else {
            console.warn('[SocketService] Auto-rejoin failed:', response?.error);
          }
        });
      }
    });

    this.socket.on('connect_error', (err) => {
      console.warn('[SocketService] Connect error:', err.message);
      this._updateConnectionStatus('reconnecting');
    });

    this.socket.on('disconnect', (reason) => {
      console.log(`[SocketService] Disconnected: ${reason}`);
      const status = reason === 'io server disconnect' ? 'disconnected' : 'reconnecting';
      this._updateConnectionStatus(status);
    });

    this.socket.on('room_presence_update', (presence) => {
      if (this.roomPresenceCallback) {
        this.roomPresenceCallback(presence);
      }
    });
  }

  setHandlers({ onPresenceUpdate, onConnectionStatus }) {
    this.roomPresenceCallback = onPresenceUpdate;
    this.connectionStatusCallback = onConnectionStatus;
  }

  joinRoom({ code }, callback) {
    if (!this.socket?.connected || !this.clientId) {
      if (callback) callback({ ok: false, error: 'not_connected' });
      return;
    }

    console.log(`[SocketService] Attempting to join: room=${code}`);
    this.socket.emit('join_room', { code, clientId: this.clientId, name: getPlayerName() }, (response) => {
      console.log('[SocketService] Join response:', response);
      if (callback) callback(response);
    });
  }

  leaveRoom({ code, clientId }) {
    if (this.socket?.connected) {
      const activeClientId = clientId || this.clientId;
      console.log(`[SocketService] Leaving: room=${code}, clientId=${activeClientId}`);
      this.socket.emit('leave_room', { code, clientId: activeClientId });
    }
  }

  _updateConnectionStatus(status) {
    if (this.connectionStatusCallback) {
      this.connectionStatusCallback(status);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

// Singleton instance
export const socketService = new SocketService();