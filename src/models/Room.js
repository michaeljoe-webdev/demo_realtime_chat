const { pool } = require('../../config/database');
const { v4: uuidv4 } = require('uuid');

class RoomModel {
  static async create({ name, description, type = 'public', createdBy, memberIds = [] }) {
    const id   = uuidv4();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        `INSERT INTO rooms (id, name, description, type, created_by) VALUES (?, ?, ?, ?, ?)`,
        [id, name, description, type, createdBy]
      );
      await conn.query(
        `INSERT INTO room_members (id, room_id, user_id, role) VALUES (?, ?, ?, 'owner')`,
        [uuidv4(), id, createdBy]
      );
      for (const memberId of memberIds) {
        if (memberId !== createdBy) {
          await conn.query(
            `INSERT INTO room_members (id, room_id, user_id) VALUES (?, ?, ?)`,
            [uuidv4(), id, memberId]
          );
        }
      }
      await conn.commit();
      return this.findById(id);
    } catch (err) { await conn.rollback(); throw err; }
    finally { conn.release(); }
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT r.*, u.username AS creator_username,
              COUNT(DISTINCT rm.user_id) AS member_count
       FROM rooms r
       LEFT JOIN users u  ON r.created_by = u.id
       LEFT JOIN room_members rm ON r.id = rm.room_id
       WHERE r.id = ?
       GROUP BY r.id`,
      [id]
    );
    return rows[0] || null;
  }

  static async findPublicRooms(limit = 50, offset = 0) {
    const [rows] = await pool.query(
      `SELECT r.*, u.username AS creator_username,
              COUNT(DISTINCT rm.user_id) AS member_count
       FROM rooms r
       LEFT JOIN users u  ON r.created_by = u.id
       LEFT JOIN room_members rm ON r.id = rm.room_id
       WHERE r.type = 'public' AND r.is_archived = FALSE
       GROUP BY r.id
       ORDER BY member_count DESC, r.created_at DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    return rows;
  }

  static async getUserRooms(userId) {
    const [rows] = await pool.query(
      `SELECT r.*, rm.role, rm.joined_at, rm.last_read_at, rm.is_muted,
              u.username AS creator_username,
              COUNT(DISTINCT rm2.user_id) AS member_count,
              (SELECT content FROM messages
               WHERE room_id = r.id AND is_deleted = FALSE
               ORDER BY created_at DESC LIMIT 1) AS last_message,
              (SELECT created_at FROM messages
               WHERE room_id = r.id AND is_deleted = FALSE
               ORDER BY created_at DESC LIMIT 1) AS last_message_at
       FROM rooms r
       JOIN room_members rm  ON r.id = rm.room_id AND rm.user_id = ?
       LEFT JOIN users u     ON r.created_by = u.id
       LEFT JOIN room_members rm2 ON r.id = rm2.room_id
       WHERE r.is_archived = FALSE
       GROUP BY r.id, rm.role, rm.joined_at, rm.last_read_at, rm.is_muted
       ORDER BY last_message_at DESC`,
      [userId]
    );
    return rows;
  }

  static async addMember(roomId, userId, role = 'member') {
    await pool.query(
      `INSERT IGNORE INTO room_members (id, room_id, user_id, role) VALUES (?, ?, ?, ?)`,
      [uuidv4(), roomId, userId, role]
    );
  }

  static async removeMember(roomId, userId) {
    await pool.query(
      `DELETE FROM room_members WHERE room_id = ? AND user_id = ?`,
      [roomId, userId]
    );
  }

  static async isMember(roomId, userId) {
    const [rows] = await pool.query(
      `SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?`,
      [roomId, userId]
    );
    return rows.length > 0;
  }

  static async getMemberRole(roomId, userId) {
    const [rows] = await pool.query(
      `SELECT role FROM room_members WHERE room_id = ? AND user_id = ?`,
      [roomId, userId]
    );
    return rows[0]?.role || null;
  }

  // Returns members with full avatar data + is_muted flag
  static async getMembers(roomId) {
    const [rows] = await pool.query(
      `SELECT u.id,
              u.username,
              u.avatar_id,
              u.avatar_bg,
              u.is_online,
              u.last_seen,
              ac.svg   AS avatar_svg,
              ac.label AS avatar_label,
              rm.role,
              rm.joined_at,
              rm.is_muted
       FROM room_members rm
       JOIN  users u           ON rm.user_id   = u.id
       LEFT JOIN avatar_catalogue ac ON u.avatar_id = ac.id
       WHERE rm.room_id = ?
       ORDER BY rm.role DESC, u.username ASC`,
      [roomId]
    );
    return rows;
  }

  // ── NEW: mute / unmute member ────────────────────────────────────────────
  static async setMuted(roomId, userId, muted) {
    await pool.query(
      `UPDATE room_members SET is_muted = ? WHERE room_id = ? AND user_id = ?`,
      [muted, roomId, userId]
    );
  }

  static async isMuted(roomId, userId) {
    const [rows] = await pool.query(
      `SELECT is_muted FROM room_members WHERE room_id = ? AND user_id = ?`,
      [roomId, userId]
    );
    return rows[0]?.is_muted === 1 || rows[0]?.is_muted === true;
  }

  static async updateLastRead(roomId, userId) {
    await pool.query(
      `UPDATE room_members SET last_read_at = CURRENT_TIMESTAMP
       WHERE room_id = ? AND user_id = ?`,
      [roomId, userId]
    );
  }

  static async getUnreadCount(roomId, userId) {
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS count
       FROM messages m
       JOIN room_members rm ON rm.room_id = m.room_id AND rm.user_id = ?
       WHERE m.room_id = ? AND m.created_at > rm.last_read_at AND m.is_deleted = FALSE`,
      [userId, roomId]
    );
    return rows[0]?.count || 0;
  }

  static async deleteRoom(roomId) {
    await pool.query('DELETE FROM rooms WHERE id = ?', [roomId]);
  }

  static async renameRoom(roomId, name, description) {
    const updates = ['name = ?', 'updated_at = CURRENT_TIMESTAMP'];
    const values  = [name];
    if (description !== undefined) { updates.push('description = ?'); values.push(description ?? null); }
    values.push(roomId);
    await pool.query(`UPDATE rooms SET ${updates.join(', ')} WHERE id = ?`, values);
    return this.findById(roomId);
  }
}

module.exports = RoomModel;
