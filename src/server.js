require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const { testConnection } = require('../config/database');
const { getRedisClient } = require('../config/redis');
const { setupSocketIO } = require('./socket');
const routes = require('./routes');

const app = express();
const server = http.createServer(app);

// ── Socket.io Setup ──────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || '*',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['websocket', 'polling'],
});

setupSocketIO(io);

// ── Express Middleware ───────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || '*',
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Ensure uploads directory exists
const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Serve uploaded files
app.use('/uploads', express.static(uploadDir));

// ── API Routes ───────────────────────────────────────────────────────────
app.use((req, _res, next) => { req.io = io; next(); });
app.use('/api/v1', routes);

// ── 404 Handler ──────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ── Global Error Handler ─────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Server] Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Startup ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;

const start = async () => {
  try {
    await testConnection();
    await getRedisClient();

    server.listen(PORT, () => {
      console.log(`\n🚀 Chat server running on port ${PORT}`);
      console.log(`   REST API:  http://localhost:${PORT}/api/v1`);
      console.log(`   WebSocket: ws://localhost:${PORT}`);
      console.log(`   Uploads:   http://localhost:${PORT}/uploads`);
      console.log(`   Env:       ${process.env.NODE_ENV || 'development'}\n`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

// Graceful shutdown
const shutdown = async () => {
  console.log('\n[Server] Shutting down gracefully...');
  server.close(() => {
    console.log('[Server] HTTP server closed');
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

start();

module.exports = { app, server, io };
