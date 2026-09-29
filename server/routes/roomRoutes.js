import express from 'express';
import rateLimit from 'express-rate-limit';
import { roomStore } from '../store/roomStore.js';

const router = express.Router();

/**
 * Rate limiters:
 * - createRoomLimiter: Max 15 room creations per 15 minutes per IP
 * - roomLookupLimiter: Max 30 room lookups per minute per IP (prevents room code brute-forcing)
 */
const createRoomLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: 429,
  message: {
    error: 'rate_limited',
    message: 'Too many rooms created from this IP. Please wait a moment and try again.',
  },
});

const roomLookupLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: 429,
  message: {
    error: 'rate_limited',
    message: 'Too many room lookup attempts. Please wait a moment and try again.',
  },
});

/**
 * GET /api/room/:code
 * Validate a room code and return basic room info (no participant details).
 */
router.get('/:code', roomLookupLimiter, (req, res) => {
  const { code } = req.params;
  const room = roomStore.getRoom(code);
  if (!room) {
    return res.status(404).json({ error: 'invalid_code', message: 'Room code not found' });
  }
  return res.json({
    code: room.code,
    createdAt: room.createdAt,
    participantCount: roomStore.participantCount(room),
    // Participant details are not exposed to unauthenticated REST requests.
    // Join via socket (join_room event) to get full presence data.
  });
});

/**
 * POST /api/room
 * Create a new room and return the room code.
 * Actual joining is handled via socket.io (join_room event).
 */
router.post('/', createRoomLimiter, (req, res) => {
  const room = roomStore.createRoom();
  return res.status(201).json({
    code: room.code,
    createdAt: room.createdAt,
  });
});

export default router;