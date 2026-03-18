const jwt       = require('jsonwebtoken');
const UserModel = require('../models/User');
const { getRedisClient, keys, TTL } = require('../../config/redis');

class AuthController {
  static async register(req, res) {
    try {
      const { username, email, password, avatarId, avatarBg } = req.body;
      if (!username || !email || !password)
        return res.status(400).json({ error: 'All fields are required' });
      if (password.length < 6)
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
      if (username.length < 3 || username.length > 50)
        return res.status(400).json({ error: 'Username must be 3-50 characters' });
      if (await UserModel.findByEmail(email))
        return res.status(409).json({ error: 'Email already in use' });
      if (await UserModel.findByUsername(username))
        return res.status(409).json({ error: 'Username already taken' });
      // Default avatar: first entry in catalogue if user didn't pick one
      let resolvedAvatarId = avatarId || null;
      let resolvedAvatarBg = avatarBg || '#000000';
      if (!resolvedAvatarId) {
        const { AVATAR_CATALOGUE } = require('../utils/avatars');
        if (AVATAR_CATALOGUE && AVATAR_CATALOGUE.length > 0) {
          resolvedAvatarId = AVATAR_CATALOGUE[0].id;
        }
      }
      const user = await UserModel.create({ username, email, password, avatarId: resolvedAvatarId, avatarBg: resolvedAvatarBg });
      const { token, expiresAt } = await AuthController._token(user);
      res.status(201).json({ user, token, expiresAt });
    } catch (err) { console.error('[Auth] Register:', err); res.status(500).json({ error: 'Registration failed' }); }
  }

  static async login(req, res) {
    try {
      const { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
      const user = await UserModel.findByEmail(email);
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });
      const valid = await UserModel.verifyPassword(password, user.password_hash);
      if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
      const { token, expiresAt } = await AuthController._token(user);
      const { password_hash, ...safeUser } = user;
      res.json({ user: safeUser, token, expiresAt });
    } catch (err) { console.error('[Auth] Login:', err); res.status(500).json({ error: 'Login failed' }); }
  }

  static async logout(req, res) {
    try {
      const redis = await getRedisClient();
      await redis.del(keys.session(req.token));
      await UserModel.updateOnlineStatus(req.user.id, false);
      res.json({ message: 'Logged out successfully' });
    } catch (err) { res.status(500).json({ error: 'Logout failed' }); }
  }

  static async me(req, res) {
    try {
      const user = await UserModel.findById(req.user.id);
      if (!user) return res.status(404).json({ error: 'User not found' });
      res.json({ user });
    } catch (err) { res.status(500).json({ error: 'Failed to get profile' }); }
  }

  static async updateAvatar(req, res) {
    try {
      const { avatarId, avatarBg } = req.body;
      const user = await UserModel.updateAvatar(req.user.id, { avatarId, avatarBg });
      // Broadcast profile update to all rooms this user is in
      if (req.io?.broadcastProfileUpdate) {
        req.io.broadcastProfileUpdate(user.id, {
          avatar_id: user.avatar_id, avatar_bg: user.avatar_bg, avatar_svg: user.avatar_svg,
        });
      }
      res.json({ user });
    } catch (err) { console.error('[Auth] UpdateAvatar:', err); res.status(500).json({ error: 'Failed to update avatar' }); }
  }

  // ── NEW: edit nickname (username) ─────────────────────────────────────────
  static async updateNickname(req, res) {
    try {
      const { username } = req.body;
      if (!username?.trim()) return res.status(400).json({ error: 'Username is required' });
      if (username.trim().length < 3 || username.trim().length > 50)
        return res.status(400).json({ error: 'Username must be 3-50 characters' });
      // Make sure it's not taken by someone else
      const existing = await UserModel.findByUsername(username.trim());
      if (existing && existing.id !== req.user.id)
        return res.status(409).json({ error: 'Username already taken' });
      const user = await UserModel.updateProfile(req.user.id, { username: username.trim() });
      // Broadcast nickname change to all shared rooms
      if (req.io?.broadcastProfileUpdate) {
        req.io.broadcastProfileUpdate(user.id, { username: user.username });
      }
      res.json({ user });
    } catch (err) { console.error('[Auth] UpdateNickname:', err); res.status(500).json({ error: 'Failed to update username' }); }
  }

  static async _token(user) {
    const payload = { id: user.id, username: user.username, email: user.email };
    const token   = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    const redis = await getRedisClient();
    await redis.setEx(keys.session(token), TTL.session, JSON.stringify(payload));
    return { token, expiresAt: new Date(Date.now() + TTL.session * 1000).toISOString() };
  }
}
module.exports = AuthController;
