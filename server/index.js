import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import roomRoutes from './routes/roomRoutes.js';
import { setupSocketHandlers } from './socket/roomSockets.js';

const app = express();
app.set('trust proxy', 1); // Trust the first proxy (ngrok)
app.use(cors());
app.use(express.json());

// API routes
app.use('/api/room', roomRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'CLOSE' });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Attach Socket.io handlers
setupSocketHandlers(io);

// Start server
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`[CLOSE Server] Running on http://127.0.0.1:${PORT}`);
});