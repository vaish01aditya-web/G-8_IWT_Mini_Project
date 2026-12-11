import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { pool } from './db/pool.js';
import { initDb } from './db/initDb.js';
import { verifyStaffToken } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import orderRoutes from './routes/orders.js';
import staffRoutes from './routes/staff.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });

const PORT = Number(process.env.PORT) || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST', 'PATCH'],
    credentials: true,
  },
});

app.set('io', io);

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());

// Socket.io room management: authenticated staff receive live orders; customers only subscribe to their own token
io.on('connection', (socket) => {
  const token = socket.handshake.auth?.token;
  if (token) {
    const staff = verifyStaffToken(token);
    if (staff) {
      socket.data.staff = staff;
      socket.join('staff_room');
    }
  }

  socket.on('join_order_room', ({ tokenNumber } = {}) => {
    if (typeof tokenNumber === 'string' && /^CP-\d+$/i.test(tokenNumber.trim())) {
      socket.join(`order:${tokenNumber.trim().toUpperCase()}`);
    }
  });
});

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    return res
      .status(500)
      .json({ status: 'error', database: 'disconnected', message: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/staff', staffRoutes);

async function startServer() {
  try {
    await initDb();
    server.listen(PORT, () => {
      console.log(`[SERVER] Central Perk API listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[SERVER] Fatal startup error:', err.message || err);
    process.exit(1);
  }
}

startServer();
