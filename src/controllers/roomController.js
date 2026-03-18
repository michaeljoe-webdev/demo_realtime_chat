const RoomModel    = require('../models/Room');
const UserModel    = require('../models/User');
const MessageModel = require('../models/Message');

class RoomController {
  static async createRoom(req, res) {
    try {
      const { name, description, type = 'public', memberIds = [] } = req.body;
      if (!name?.trim()) return res.status(400).json({ error: 'Room name is required' });
      if (name.length > 100) return res.status(400).json({ error: 'Room name too long' });
      const room = await RoomModel.create({
        name: name.trim(), description: description?.trim(),
        type, createdBy: req.user.id, memberIds,
      });
      // Broadcast to all online users so Discover updates in real time
      if (req.io && room.type === 'public') {
        req.io.emit('room:created', { room });
      }
      res.status(201).json({ room });
    } catch (err) { console.error('[Room] Create:', err); res.status(500).json({ error: 'Failed to create room' }); }
  }

  static async getPublicRooms(req, res) {
    try {
      const { limit = 50, offset = 0 } = req.query;
      res.json({ rooms: await RoomModel.findPublicRooms(Number(limit), Number(offset)) });
    } catch (err) { res.status(500).json({ error: 'Failed to fetch rooms' }); }
  }

  static async getMyRooms(req, res) {
    try { res.json({ rooms: await RoomModel.getUserRooms(req.user.id) }); }
    catch (err) { res.status(500).json({ error: 'Failed to fetch your rooms' }); }
  }

  static async getRoom(req, res) {
    try {
      const room = await RoomModel.findById(req.params.roomId);
      if (!room) return res.status(404).json({ error: 'Room not found' });
      const isMember = await RoomModel.isMember(req.params.roomId, req.user.id);
      if (!isMember && room.type !== 'public') return res.status(403).json({ error: 'Access denied' });
      res.json({ room });
    } catch (err) { res.status(500).json({ error: 'Failed to fetch room' }); }
  }

  static async joinRoom(req, res) {
    try {
      const { roomId } = req.params;
      const room = await RoomModel.findById(roomId);
      if (!room) return res.status(404).json({ error: 'Room not found' });
      if (room.type !== 'public') return res.status(403).json({ error: 'Cannot join private room' });
      if (await RoomModel.isMember(roomId, req.user.id)) return res.status(409).json({ error: 'Already a member' });
      await RoomModel.addMember(roomId, req.user.id);
      res.json({ message: 'Joined room successfully' });
    } catch (err) { res.status(500).json({ error: 'Failed to join room' }); }
  }

  static async leaveRoom(req, res) {
    try {
      const { roomId } = req.params;
      const role = await RoomModel.getMemberRole(roomId, req.user.id);
      if (!role) return res.status(404).json({ error: 'Not a member of this room' });
      if (role === 'owner') return res.status(400).json({ error: 'Room owner cannot leave. Delete the room instead.' });
      await RoomModel.removeMember(roomId, req.user.id);
      if (req.io) {
        req.io.to(`room:${roomId}`).emit('room:user_left', {
          roomId, userId: req.user.id, username: req.user.username,
        });
        const updatedRoom = await RoomModel.findById(roomId);
        if (updatedRoom) req.io.to(`room:${roomId}`).emit('room:member_count', {
          roomId, count: updatedRoom.member_count,
        });
      }
      res.json({ message: 'Left room successfully' });
    } catch (err) { res.status(500).json({ error: 'Failed to leave room' }); }
  }

  static async deleteRoom(req, res) {
    try {
      const { roomId } = req.params;
      const room = await RoomModel.findById(roomId);
      if (!room) return res.status(404).json({ error: 'Room not found' });
      const role = await RoomModel.getMemberRole(roomId, req.user.id);
      if (role !== 'owner') return res.status(403).json({ error: 'Only the room owner can delete this channel' });
      await RoomModel.deleteRoom(roomId);
      if (req.io) {
        req.io.to(`room:${roomId}`).emit('room:deleted', { roomId });
        req.io.emit('room:removed_from_discover', { roomId }); // update everyone's Discover
      }
      res.json({ message: 'Room deleted successfully' });
    } catch (err) { console.error('[Room] Delete:', err); res.status(500).json({ error: 'Failed to delete room' }); }
  }

  static async getMembers(req, res) {
    try {
      const { roomId } = req.params;
      if (!(await RoomModel.isMember(roomId, req.user.id))) return res.status(403).json({ error: 'Access denied' });
      res.json({ members: await RoomModel.getMembers(roomId) });
    } catch (err) { res.status(500).json({ error: 'Failed to fetch members' }); }
  }

  static async addMember(req, res) {
    try {
      const { roomId } = req.params;
      const { userId } = req.body;
      if (!userId) return res.status(400).json({ error: 'userId is required' });
      const room = await RoomModel.findById(roomId);
      if (!room) return res.status(404).json({ error: 'Room not found' });
      const myRole = await RoomModel.getMemberRole(roomId, req.user.id);
      if (!myRole || (myRole !== 'owner' && myRole !== 'admin'))
        return res.status(403).json({ error: 'Only the owner or admin can add members' });
      const targetUser = await UserModel.findById(userId);
      if (!targetUser) return res.status(404).json({ error: 'User not found' });
      if (await RoomModel.isMember(roomId, userId))
        return res.status(409).json({ error: 'User is already a member' });
      await RoomModel.addMember(roomId, userId);
      if (req.io) {
        req.io.to(`room:${roomId}`).emit('room:member_added', {
          roomId,
          user: { id: targetUser.id, username: targetUser.username,
                  avatar_id: targetUser.avatar_id, avatar_bg: targetUser.avatar_bg,
                  avatar_svg: targetUser.avatar_svg },
          addedBy: req.user.username,
        });
      }
      res.json({ message: `${targetUser.username} added to the room`, user: targetUser });
    } catch (err) { console.error('[Room] AddMember:', err); res.status(500).json({ error: 'Failed to add member' }); }
  }

  static async removeMember(req, res) {
    try {
      const { roomId, userId } = req.params;
      const myRole = await RoomModel.getMemberRole(roomId, req.user.id);
      if (!myRole || (myRole !== 'owner' && myRole !== 'admin'))
        return res.status(403).json({ error: 'Only the owner or admin can remove members' });
      const targetRole = await RoomModel.getMemberRole(roomId, userId);
      if (!targetRole) return res.status(404).json({ error: 'User is not a member' });
      if (targetRole === 'owner') return res.status(400).json({ error: 'Cannot remove the room owner' });
      await RoomModel.removeMember(roomId, userId);
      if (req.io) req.io.to(`room:${roomId}`).emit('room:member_removed', { roomId, userId });
      res.json({ message: 'Member removed' });
    } catch (err) { console.error('[Room] RemoveMember:', err); res.status(500).json({ error: 'Failed to remove member' }); }
  }

  // ── NEW: mute / unmute member ────────────────────────────────────────────
  static async muteMember(req, res) {
    try {
      const { roomId, userId } = req.params;
      const { muted } = req.body;   // true = mute, false = unmute
      const myRole = await RoomModel.getMemberRole(roomId, req.user.id);
      if (!myRole || (myRole !== 'owner' && myRole !== 'admin'))
        return res.status(403).json({ error: 'Only the owner or admin can mute members' });
      const targetRole = await RoomModel.getMemberRole(roomId, userId);
      if (!targetRole) return res.status(404).json({ error: 'User is not a member' });
      if (targetRole === 'owner') return res.status(400).json({ error: 'Cannot mute the room owner' });
      await RoomModel.setMuted(roomId, userId, !!muted);
      if (req.io) {
        req.io.to(`room:${roomId}`).emit('room:member_muted', { roomId, userId, muted: !!muted, by: req.user.username });
      }
      res.json({ message: muted ? 'Member muted' : 'Member unmuted', muted: !!muted });
    } catch (err) { console.error('[Room] MuteMember:', err); res.status(500).json({ error: 'Failed to mute member' }); }
  }

  // ── Rename room (owner/admin) ────────────────────────────────────────────
  static async renameRoom(req, res) {
    try {
      const { roomId } = req.params;
      const { name, description } = req.body;
      if (!name?.trim())         return res.status(400).json({ error: 'Room name is required' });
      if (name.trim().length > 100) return res.status(400).json({ error: 'Room name too long' });
      const myRole = await RoomModel.getMemberRole(roomId, req.user.id);
      if (!myRole || (myRole !== 'owner' && myRole !== 'admin'))
        return res.status(403).json({ error: 'Only the owner or admin can rename this channel' });
      const room = await RoomModel.renameRoom(roomId, name.trim(), description);
      if (req.io) {
        req.io.to(`room:${roomId}`).emit('room:renamed', {
          roomId, name: room.name, description: room.description, by: req.user.username,
        });
      }
      res.json({ room });
    } catch (err) { console.error('[Room] Rename:', err); res.status(500).json({ error: 'Failed to rename room' }); }
  }

  static async getMessages(req, res) {
    try {
      const { roomId } = req.params;
      const { limit = 50, before, after } = req.query;
      const isMember = await RoomModel.isMember(roomId, req.user.id);
      const room = await RoomModel.findById(roomId);
      if (!isMember && room?.type !== 'public') return res.status(403).json({ error: 'Access denied' });
      const messages = await MessageModel.getRoomMessages(roomId, { limit: Number(limit), before, after });
      await RoomModel.updateLastRead(roomId, req.user.id);
      res.json({ messages });
    } catch (err) { res.status(500).json({ error: 'Failed to fetch messages' }); }
  }

  static async searchMessages(req, res) {
    try {
      const { roomId } = req.params;
      const { q, limit = 20 } = req.query;
      if (!q?.trim()) return res.status(400).json({ error: 'Search query required' });
      if (!(await RoomModel.isMember(roomId, req.user.id))) return res.status(403).json({ error: 'Access denied' });
      res.json({ messages: await MessageModel.searchMessages(roomId, q, Number(limit)) });
    } catch (err) { res.status(500).json({ error: 'Failed to search messages' }); }
  }
}
module.exports = RoomController;
