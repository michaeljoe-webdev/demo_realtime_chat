const { pool } = require('../../config/database');
const { getRedisClient, keys, TTL } = require('../../config/redis');
const { v4: uuidv4 } = require('uuid');

const AVATAR_JOIN = `LEFT JOIN avatar_catalogue ac ON u.avatar_id = ac.id`;
const AVATAR_COLS = `u.username, u.avatar_id, u.avatar_bg, ac.svg AS avatar_svg`;

class MessageModel {
  static async create({ roomId, userId, content, type = 'text', fileUrl, fileName, fileSize, fileMimeType, replyTo }) {
    const id = uuidv4();
    await pool.query(
      `INSERT INTO messages
         (id, room_id, user_id, content, type, file_url, file_name, file_size, file_mime_type, reply_to)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, roomId, userId, content, type, fileUrl, fileName, fileSize, fileMimeType, replyTo]
    );
    const redis = await getRedisClient();
    await redis.del(keys.messageCache(roomId));
    return this.findById(id);
  }

  static async findById(id) {
    const [rows] = await pool.query(
      `SELECT m.*,
              ${AVATAR_COLS},
              reply_msg.content  AS reply_content,
              reply_usr.username AS reply_username
       FROM messages m
       JOIN  users u               ON m.user_id   = u.id
       ${AVATAR_JOIN}
       LEFT JOIN messages reply_msg ON m.reply_to    = reply_msg.id
       LEFT JOIN users   reply_usr  ON reply_msg.user_id = reply_usr.id
       WHERE m.id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async getRoomMessages(roomId, { limit = 50, before, after } = {}) {
    if (!before && !after) {
      const redis  = await getRedisClient();
      const cached = await redis.get(keys.messageCache(roomId));
      if (cached) return JSON.parse(cached);
    }
    let query = `
      SELECT m.*,
             ${AVATAR_COLS},
             reply_msg.content  AS reply_content,
             reply_usr.username AS reply_username
      FROM messages m
      JOIN  users u               ON m.user_id   = u.id
      ${AVATAR_JOIN}
      LEFT JOIN messages reply_msg ON m.reply_to    = reply_msg.id
      LEFT JOIN users   reply_usr  ON reply_msg.user_id = reply_usr.id
      WHERE m.room_id = ? AND m.is_deleted = FALSE
    `;
    const params = [roomId];
    if (before) { query += ` AND m.created_at < ?`; params.push(before); }
    if (after)  { query += ` AND m.created_at > ?`; params.push(after);  }
    query += ` ORDER BY m.created_at DESC LIMIT ?`;
    params.push(limit);
    const [rows]   = await pool.query(query, params);
    const messages = rows.reverse();
    if (!before && !after) {
      const redis = await getRedisClient();
      await redis.setEx(keys.messageCache(roomId), TTL.messages, JSON.stringify(messages));
    }
    return messages;
  }

  static async update(messageId, userId, content) {
    const [result] = await pool.query(
      `UPDATE messages SET content = ?, is_edited = TRUE WHERE id = ? AND user_id = ?`,
      [content, messageId, userId]
    );
    if (result.affectedRows === 0) return null;
    const msg = await this.findById(messageId);
    if (msg) {
      const redis = await getRedisClient();
      await redis.del(keys.messageCache(msg.room_id));
    }
    return msg;
  }

  static async softDelete(messageId, userId) {
    const msg = await this.findById(messageId);
    if (!msg) return null;
    await pool.query(
      `UPDATE messages SET is_deleted = TRUE, content = NULL WHERE id = ? AND user_id = ?`,
      [messageId, userId]
    );
    const redis = await getRedisClient();
    await redis.del(keys.messageCache(msg.room_id));
    return msg;
  }

  static async addReaction(messageId, userId, emoji) {
    try {
      await pool.query(
        `INSERT INTO message_reactions (id, message_id, user_id, emoji) VALUES (?, ?, ?, ?)`,
        [uuidv4(), messageId, userId, emoji]
      );
      return true;
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') return false;
      throw err;
    }
  }

  static async removeReaction(messageId, userId, emoji) {
    const [result] = await pool.query(
      `DELETE FROM message_reactions WHERE message_id = ? AND user_id = ? AND emoji = ?`,
      [messageId, userId, emoji]
    );
    return result.affectedRows > 0;
  }

  static async getReactions(messageId) {
    const [rows] = await pool.query(
      `SELECT emoji,
              COUNT(*)                AS count,
              JSON_ARRAYAGG(u.username) AS users
       FROM message_reactions mr
       JOIN users u ON mr.user_id = u.id
       WHERE mr.message_id = ?
       GROUP BY emoji`,
      [messageId]
    );
    return rows;
  }

  // ── FIX: use LIKE search so short queries work without FULLTEXT constraints ──
  static async searchMessages(roomId, query, limit = 20) {
    const safe = query.replace(/[%_\\]/g, c => `\\${c}`);
    const [rows] = await pool.query(
      `SELECT m.*,
              ${AVATAR_COLS}
       FROM messages m
       JOIN  users u ON m.user_id = u.id
       ${AVATAR_JOIN}
       WHERE m.room_id = ? AND m.is_deleted = FALSE
         AND m.content LIKE ?
       ORDER BY m.created_at ASC
       LIMIT ?`,
      [roomId, `%${safe}%`, limit]
    );
    return rows;
  }
}

module.exports = MessageModel;
