const express    = require('express');
const rateLimit  = require('express-rate-limit');
const Auth       = require('../controllers/authController');
const Room       = require('../controllers/roomController');
const File       = require('../controllers/fileController');
const { authMiddleware } = require('../middleware/auth');
const UserModel  = require('../models/User');
const { AVATAR_CATALOGUE, AVATAR_CATEGORIES } = require('../utils/avatars');

const router = express.Router();
const authLimit   = rateLimit({ windowMs:15*60*1000, max:20, message:{error:'Too many attempts'} });
const uploadLimit = rateLimit({ windowMs:60*1000,    max:10, message:{error:'Too many uploads'}  });

// ── Auth ──────────────────────────────────────────────────────────────────────
router.post  ('/auth/register',       authLimit, Auth.register);
router.post  ('/auth/login',          authLimit, Auth.login);
router.post  ('/auth/logout',         authMiddleware, Auth.logout);
router.get   ('/auth/me',             authMiddleware, Auth.me);
router.patch ('/auth/avatar',         authMiddleware, Auth.updateAvatar);
router.patch ('/auth/nickname',       authMiddleware, Auth.updateNickname);

// ── Avatar catalogue ──────────────────────────────────────────────────────────
router.get('/avatars', authMiddleware, (_req, res) => {
  res.json({ avatars: AVATAR_CATALOGUE, categories: AVATAR_CATEGORIES });
});

// ── Users ─────────────────────────────────────────────────────────────────────
router.get('/users/online/count', authMiddleware, async (_req, res) => {
  try {
    const { pool } = require('../../config/database');
    const [[row]] = await pool.query('SELECT COUNT(*) AS count FROM users WHERE is_online = TRUE');
    res.json({ count: row.count });
  } catch (err) { res.status(500).json({ error: 'Failed to get online count' }); }
});

router.get('/users/search', authMiddleware, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q?.trim()) return res.status(400).json({ error: 'Query required' });
    res.json({ users: await UserModel.searchUsers(q, req.user.id) });
  } catch { res.status(500).json({ error: 'Search failed' }); }
});

router.get('/users/:userId', authMiddleware, async (req, res) => {
  try {
    const user = await UserModel.findById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch { res.status(500).json({ error: 'Failed to fetch user' }); }
});

// ── Rooms ─────────────────────────────────────────────────────────────────────
router.post  ('/rooms',                               authMiddleware, Room.createRoom);
router.get   ('/rooms',                               authMiddleware, Room.getPublicRooms);
router.get   ('/rooms/me',                            authMiddleware, Room.getMyRooms);
router.get   ('/rooms/:roomId',                       authMiddleware, Room.getRoom);
router.post  ('/rooms/:roomId/join',                  authMiddleware, Room.joinRoom);
router.delete('/rooms/:roomId/leave',                 authMiddleware, Room.leaveRoom);
router.delete('/rooms/:roomId',                       authMiddleware, Room.deleteRoom);
router.patch ('/rooms/:roomId',                       authMiddleware, Room.renameRoom);
router.get   ('/rooms/:roomId/members',               authMiddleware, Room.getMembers);
router.post  ('/rooms/:roomId/members',               authMiddleware, Room.addMember);
router.delete('/rooms/:roomId/members/:userId',       authMiddleware, Room.removeMember);
router.patch ('/rooms/:roomId/members/:userId/mute',  authMiddleware, Room.muteMember);  // NEW
router.get   ('/rooms/:roomId/messages',              authMiddleware, Room.getMessages);
router.get   ('/rooms/:roomId/messages/search',       authMiddleware, Room.searchMessages);

// ── Files ─────────────────────────────────────────────────────────────────────
router.post('/files/upload',
  authMiddleware, uploadLimit,
  File.getUploadMiddleware(),
  File.uploadFile,
  File.handleUploadError
);

router.get('/health', (_req, res) => res.json({ status:'ok', ts: new Date().toISOString() }));

module.exports = router;
