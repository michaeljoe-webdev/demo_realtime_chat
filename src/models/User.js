const { pool } = require('../../config/database');
const bcrypt    = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// Safe columns — never return password_hash
const SAFE_COLS = `
  u.id, u.username, u.email,
  u.avatar_id, u.avatar_bg, u.bio,
  u.is_online, u.last_seen, u.created_at,
  ac.svg   AS avatar_svg,
  ac.label AS avatar_label
`;
const AVATAR_JOIN = `LEFT JOIN avatar_catalogue ac ON u.avatar_id = ac.id`;

class UserModel {
  static async create({ username, email, password, avatarId = null, avatarBg = '#5b6af0' }) {
    const id           = uuidv4();
    const passwordHash = await bcrypt.hash(password, 12);

    await pool.query(
      `INSERT INTO users (id, username, email, password_hash, avatar_id, avatar_bg)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, username, email, passwordHash, avatarId, avatarBg]
    );

    return this.findById(id);
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT ${SAFE_COLS}
       FROM users u
       ${AVATAR_JOIN}
       WHERE u.id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  // findByEmail returns password_hash too (needed for login verification)
  static async findByEmail(email) {
    const [rows] = await pool.query(
      `SELECT u.*,
              ac.svg   AS avatar_svg,
              ac.label AS avatar_label
       FROM users u
       ${AVATAR_JOIN}
       WHERE u.email = ?`,
      [email]
    );
    return rows[0] || null;
  }

  static async findByUsername(username) {
    const [rows] = await pool.query(
      `SELECT ${SAFE_COLS}
       FROM users u
       ${AVATAR_JOIN}
       WHERE u.username = ?`,
      [username]
    );
    return rows[0] || null;
  }

  static async verifyPassword(plain, hash) {
    return bcrypt.compare(plain, hash);
  }

  static async updateOnlineStatus(userId, isOnline) {
    await pool.query(
      `UPDATE users SET is_online = ?, last_seen = CURRENT_TIMESTAMP WHERE id = ?`,
      [isOnline, userId]
    );
  }

  static async updateProfile(userId, { username, bio }) {
    const updates = [];
    const values  = [];

    if (username)          { updates.push('username = ?'); values.push(username); }
    if (bio !== undefined) { updates.push('bio = ?');      values.push(bio);      }

    if (updates.length) {
      values.push(userId);
      await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
    }

    return this.findById(userId);
  }

  static async updateAvatar(userId, { avatarId, avatarBg }) {
    const updates = [];
    const values  = [];

    if (avatarId !== undefined) { updates.push('avatar_id = ?'); values.push(avatarId || null); }
    if (avatarBg !== undefined) { updates.push('avatar_bg = ?'); values.push(avatarBg);         }

    if (!updates.length) return this.findById(userId);

    values.push(userId);
    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
    return this.findById(userId);
  }

  static async searchUsers(query, currentUserId, limit = 20) {
    const [rows] = await pool.query(
      `SELECT ${SAFE_COLS}
       FROM users u
       ${AVATAR_JOIN}
       WHERE (u.username LIKE ? OR u.email LIKE ?) AND u.id != ?
       LIMIT ?`,
      [`%${query}%`, `%${query}%`, currentUserId, limit]
    );
    return rows;
  }
}

module.exports = UserModel;
