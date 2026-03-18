const jwt = require('jsonwebtoken');
const { getRedisClient, keys } = require('../../config/redis');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check if session still valid in Redis
    const redis = await getRedisClient();
    const session = await redis.get(keys.session(token));
    if (!session) {
      return res.status(401).json({ error: 'Session expired or invalidated' });
    }

    req.user = decoded;
    req.token = token;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Socket.io auth middleware
const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
    if (!token) return next(new Error('Authentication required'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const redis = await getRedisClient();
    const session = await redis.get(keys.session(token));
    if (!session) return next(new Error('Session expired'));

    socket.user = decoded;
    socket.token = token;
    next();
  } catch (err) {
    next(new Error('Invalid token'));
  }
};

module.exports = { authMiddleware, socketAuthMiddleware };
