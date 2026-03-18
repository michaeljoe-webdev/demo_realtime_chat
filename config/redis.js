const { createClient } = require('redis');
require('dotenv').config();

let client;

const getRedisClient = async () => {
  if (client && client.isOpen) return client;

  client = createClient({
    socket: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT) || 6379,
      reconnectStrategy: (retries) => {
        if (retries > 10) {
          console.error('[Redis] Max reconnection attempts reached');
          return new Error('Max reconnection attempts reached');
        }
        return Math.min(retries * 100, 3000);
      },
    },
    password: process.env.REDIS_PASSWORD || undefined,
  });

  client.on('connect', () => console.log('[Redis] Connected successfully'));
  client.on('error', (err) => console.error('[Redis] Error:', err.message));
  client.on('reconnecting', () => console.log('[Redis] Reconnecting...'));

  await client.connect();
  return client;
};

// Key builders
const keys = {
  session: (token) => `session:${token}`,
  userOnline: (userId) => `online:${userId}`,
  roomUsers: (roomId) => `room:${roomId}:users`,
  roomTyping: (roomId) => `room:${roomId}:typing`,
  userRooms: (userId) => `user:${userId}:rooms`,
  messageCache: (roomId) => `messages:${roomId}`,
  rateLimitMsg: (userId) => `ratelimit:msg:${userId}`,
};

const TTL = {
  session: parseInt(process.env.REDIS_TTL) || 86400,   // 1 day
  online: 300,      // 5 minutes (refreshed on heartbeat)
  typing: 5,        // 5 seconds
  messages: 3600,   // 1 hour cache
  rateLimit: 60,    // 1 minute window
};

module.exports = { getRedisClient, keys, TTL };
