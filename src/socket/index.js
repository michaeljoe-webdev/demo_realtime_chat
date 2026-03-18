const { socketAuthMiddleware } = require('../middleware/auth');
const { getRedisClient, keys, TTL } = require('../../config/redis');
const MessageModel = require('../models/Message');
const RoomModel    = require('../models/Room');
const UserModel    = require('../models/User');

const EVENTS = {
  CONNECT: 'connect', DISCONNECT: 'disconnect', ERROR: 'error',

  // Room lifecycle — all now socket-driven
  JOIN_ROOM:       'room:join',
  LEAVE_ROOM:      'room:leave',
  USER_JOINED_ROOM:'room:user_joined',
  USER_LEFT_ROOM:  'room:user_left',
  ROOM_CREATED:    'room:created',      // new public room broadcast to everyone
  ROOM_DELETED:    'room:deleted',
  ROOM_RENAMED:    'room:renamed',
  ROOM_LEFT:       'room:left',         // ack back to the leaver

  // Membership
  MEMBER_ADDED:    'room:member_added',
  MEMBER_REMOVED:  'room:member_removed',
  MEMBER_MUTED:    'room:member_muted',

  // Messages
  SEND_MESSAGE:    'message:send',
  NEW_MESSAGE:     'message:new',
  EDIT_MESSAGE:    'message:edit',
  MESSAGE_EDITED:  'message:edited',
  DELETE_MESSAGE:  'message:delete',
  MESSAGE_DELETED: 'message:deleted',

  // Reactions
  ADD_REACTION:    'reaction:add',
  REACTION_UPDATED:'reaction:updated',

  // Typing
  TYPING_START:    'typing:start',
  TYPING_STOP:     'typing:stop',
  TYPING_UPDATE:   'typing:update',

  // Presence
  USER_ONLINE:     'presence:online',
  USER_OFFLINE:    'presence:offline',
  SYSTEM_ONLINE_COUNT: 'system:online_count',

  // Profile
  USER_PROFILE_UPDATED: 'user:profile_updated', // avatar/nickname changed

  HEARTBEAT: 'heartbeat',
};

const setupSocketIO = (io) => {
  io.use(socketAuthMiddleware);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  async function broadcastOnlineCount() {
    try {
      const { pool } = require('../../config/database');
      const [[row]] = await pool.query('SELECT COUNT(*) AS count FROM users WHERE is_online = TRUE');
      io.emit(EVENTS.SYSTEM_ONLINE_COUNT, { count: row.count });
    } catch (err) { console.error('[Socket] Online count error:', err.message); }
  }

  async function getTypingUsers(redis, roomId) {
    const data = await redis.hGetAll(keys.roomTyping(roomId));
    return Object.entries(data).map(([id, name]) => ({ id, username: name }));
  }

  // Broadcast a user's profile update to every room they belong to
  async function broadcastProfileUpdate(userId, profile) {
    try {
      const rooms = await RoomModel.getUserRooms(userId);
      for (const room of rooms) {
        io.to(`room:${room.id}`).emit(EVENTS.USER_PROFILE_UPDATED, {
          userId, ...profile,
        });
      }
    } catch (err) { console.error('[Socket] Profile broadcast error:', err.message); }
  }

  // ── Connection ───────────────────────────────────────────────────────────────
  io.on(EVENTS.CONNECT, async (socket) => {
    const userId   = socket.user.id;
    const username = socket.user.username;
    console.log(`[Socket] ${username} connected (${socket.id})`);

    try {
      const redis = await getRedisClient();

      await redis.setEx(keys.userOnline(userId), TTL.online, socket.id);
      await UserModel.updateOnlineStatus(userId, true);

      // Re-join all rooms the user belongs to
      const rooms = await RoomModel.getUserRooms(userId);
      for (const room of rooms) {
        socket.join(`room:${room.id}`);
        await redis.sAdd(keys.roomUsers(room.id), userId);
      }

      socket.broadcast.emit(EVENTS.USER_ONLINE, { userId, username });
      broadcastOnlineCount();

      // ── Room: Join ────────────────────────────────────────────────────────────
      socket.on(EVENTS.JOIN_ROOM, async ({ roomId }, callback) => {
        try {
          const room = await RoomModel.findById(roomId);
          if (!room) return callback?.({ error: 'Room not found' });

          let isMember = await RoomModel.isMember(roomId, userId);
          if (!isMember && room.type === 'public') {
            await RoomModel.addMember(roomId, userId);
            isMember = true;
          } else if (!isMember) {
            return callback?.({ error: 'Access denied' });
          }

          socket.join(`room:${roomId}`);
          await redis.sAdd(keys.roomUsers(roomId), userId);

          const messages = await MessageModel.getRoomMessages(roomId, { limit: 50 });
          const members  = await RoomModel.getMembers(roomId);

          const joinedUser = await UserModel.findById(userId);
          socket.to(`room:${roomId}`).emit(EVENTS.USER_JOINED_ROOM, {
            roomId, userId, username,
            avatar_id:  joinedUser?.avatar_id  || null,
            avatar_bg:  joinedUser?.avatar_bg  || '#000000',
            avatar_svg: joinedUser?.avatar_svg || null,
          });

          // Tell all members the member count changed
          const updatedRoom = await RoomModel.findById(roomId);
          io.to(`room:${roomId}`).emit('room:member_count', {
            roomId, count: updatedRoom.member_count,
          });

          callback?.({ room: updatedRoom, messages, members });
        } catch (err) {
          console.error('[Socket] Join room:', err);
          callback?.({ error: 'Failed to join room' });
        }
      });

      // ── Room: Leave ───────────────────────────────────────────────────────────
      socket.on(EVENTS.LEAVE_ROOM, async ({ roomId }, callback) => {
        try {
          socket.leave(`room:${roomId}`);
          await redis.sRem(keys.roomUsers(roomId), userId);
          socket.to(`room:${roomId}`).emit(EVENTS.USER_LEFT_ROOM, { roomId, userId, username });
          callback?.({ success: true });
        } catch (err) { callback?.({ error: 'Failed to leave room' }); }
      });

      // ── Room: Create (via socket) ─────────────────────────────────────────────
      socket.on('room:create', async ({ name, description, type = 'public', memberIds = [] }, callback) => {
        try {
          if (!name?.trim()) return callback?.({ error: 'Room name is required' });
          if (name.length > 100) return callback?.({ error: 'Room name too long' });

          const room = await RoomModel.create({
            name: name.trim(), description: description?.trim(),
            type, createdBy: userId, memberIds,
          });

          // Creator joins the socket room immediately
          socket.join(`room:${room.id}`);
          await redis.sAdd(keys.roomUsers(room.id), userId);

          // If members were added (private/DM), join their sockets to the room too
          for (const memberId of memberIds) {
            if (memberId !== userId) {
              const memberSocketId = await redis.get(keys.userOnline(memberId));
              if (memberSocketId) {
                const memberSocket = io.sockets.sockets.get(memberSocketId);
                if (memberSocket) {
                  memberSocket.join(`room:${room.id}`);
                  await redis.sAdd(keys.roomUsers(room.id), memberId);
                  // Notify the added member about their new room
                  memberSocket.emit('room:added_to', { room });
                }
              }
            }
          }

          // Public rooms: broadcast to everyone so their Discover list updates live
          if (type === 'public') {
            socket.broadcast.emit(EVENTS.ROOM_CREATED, { room });
          }

          callback?.({ room });
        } catch (err) {
          console.error('[Socket] Create room:', err);
          callback?.({ error: 'Failed to create room' });
        }
      });

      // ── Room: Delete (via socket) ─────────────────────────────────────────────
      socket.on('room:delete', async ({ roomId }, callback) => {
        try {
          const room = await RoomModel.findById(roomId);
          if (!room) return callback?.({ error: 'Room not found' });
          const role = await RoomModel.getMemberRole(roomId, userId);
          if (role !== 'owner') return callback?.({ error: 'Only the room owner can delete this channel' });

          await RoomModel.deleteRoom(roomId);

          // Notify all room members
          io.to(`room:${roomId}`).emit(EVENTS.ROOM_DELETED, { roomId });
          // Also broadcast to everyone for Discover list cleanup
          io.emit('room:removed_from_discover', { roomId });

          callback?.({ success: true });
        } catch (err) {
          console.error('[Socket] Delete room:', err);
          callback?.({ error: 'Failed to delete room' });
        }
      });

      // ── Room: Rename (via socket) ─────────────────────────────────────────────
      socket.on('room:rename', async ({ roomId, name, description }, callback) => {
        try {
          if (!name?.trim()) return callback?.({ error: 'Room name is required' });
          const myRole = await RoomModel.getMemberRole(roomId, userId);
          if (!myRole || (myRole !== 'owner' && myRole !== 'admin'))
            return callback?.({ error: 'Only the owner or admin can rename this channel' });

          const room = await RoomModel.renameRoom(roomId, name.trim(), description);
          io.to(`room:${roomId}`).emit(EVENTS.ROOM_RENAMED, {
            roomId, name: room.name, description: room.description, by: username,
          });
          // Update public discover list for everyone if public room
          if (room.type === 'public') {
            socket.broadcast.emit('room:discover_update', {
              roomId, name: room.name, description: room.description,
            });
          }
          callback?.({ room });
        } catch (err) {
          console.error('[Socket] Rename room:', err);
          callback?.({ error: 'Failed to rename room' });
        }
      });

      // ── Room: Leave (persistent) ──────────────────────────────────────────────
      socket.on('room:leave_persistent', async ({ roomId }, callback) => {
        try {
          const role = await RoomModel.getMemberRole(roomId, userId);
          if (!role) return callback?.({ error: 'Not a member' });
          if (role === 'owner') return callback?.({ error: 'Room owner cannot leave. Delete the room instead.' });

          await RoomModel.removeMember(roomId, userId);
          socket.leave(`room:${roomId}`);
          await redis.sRem(keys.roomUsers(roomId), userId);

          // Notify remaining members
          socket.to(`room:${roomId}`).emit(EVENTS.USER_LEFT_ROOM, { roomId, userId, username });

          // Update member count
          const updatedRoom = await RoomModel.findById(roomId);
          if (updatedRoom) {
            io.to(`room:${roomId}`).emit('room:member_count', {
              roomId, count: updatedRoom.member_count,
            });
          }

          callback?.({ success: true });
        } catch (err) {
          console.error('[Socket] Leave room:', err);
          callback?.({ error: 'Failed to leave room' });
        }
      });

      // ── Messages ──────────────────────────────────────────────────────────────
      socket.on(EVENTS.SEND_MESSAGE, async (data, callback) => {
        try {
          const { roomId, content, type = 'text', fileUrl, fileName, fileSize, fileMimeType, replyTo } = data;
          const rateLimitKey = keys.rateLimitMsg(userId);
          const count = await redis.incr(rateLimitKey);
          if (count === 1) await redis.expire(rateLimitKey, TTL.rateLimit);
          if (count > 30) return callback?.({ error: 'Rate limit exceeded. Slow down!' });

          const isMember = await RoomModel.isMember(roomId, userId);
          if (!isMember) return callback?.({ error: 'Not a member of this room' });
          const isMuted = await RoomModel.isMuted(roomId, userId);
          if (isMuted) return callback?.({ error: 'You are muted in this channel' });
          if (!content?.trim() && type === 'text') return callback?.({ error: 'Message content required' });

          const message = await MessageModel.create({
            roomId, userId, content: content?.trim(),
            type, fileUrl, fileName, fileSize, fileMimeType, replyTo,
          });
          io.to(`room:${roomId}`).emit(EVENTS.NEW_MESSAGE, { message });
          await RoomModel.updateLastRead(roomId, userId);
          callback?.({ message });
        } catch (err) {
          console.error('[Socket] Send message:', err);
          callback?.({ error: 'Failed to send message' });
        }
      });

      socket.on(EVENTS.EDIT_MESSAGE, async ({ messageId, content }, callback) => {
        try {
          if (!content?.trim()) return callback?.({ error: 'Content cannot be empty' });
          const message = await MessageModel.update(messageId, userId, content.trim());
          if (!message) return callback?.({ error: 'Message not found or unauthorized' });
          io.to(`room:${message.room_id}`).emit(EVENTS.MESSAGE_EDITED, { message });
          callback?.({ message });
        } catch (err) { callback?.({ error: 'Failed to edit message' }); }
      });

      socket.on(EVENTS.DELETE_MESSAGE, async ({ messageId }, callback) => {
        try {
          const message = await MessageModel.softDelete(messageId, userId);
          if (!message) return callback?.({ error: 'Message not found or unauthorized' });
          io.to(`room:${message.room_id}`).emit(EVENTS.MESSAGE_DELETED, {
            messageId, roomId: message.room_id,
          });
          callback?.({ success: true });
        } catch (err) { callback?.({ error: 'Failed to delete message' }); }
      });

      // ── Reactions ─────────────────────────────────────────────────────────────
      socket.on(EVENTS.ADD_REACTION, async ({ messageId, emoji, roomId }, callback) => {
        try {
          await MessageModel.addReaction(messageId, userId, emoji);
          const reactions = await MessageModel.getReactions(messageId);
          io.to(`room:${roomId}`).emit(EVENTS.REACTION_UPDATED, { messageId, reactions });
          callback?.({ reactions });
        } catch (err) { callback?.({ error: 'Failed to add reaction' }); }
      });

      // ── Typing ────────────────────────────────────────────────────────────────
      socket.on(EVENTS.TYPING_START, async ({ roomId }) => {
        const typingKey = keys.roomTyping(roomId);
        await redis.hSet(typingKey, userId, username);
        await redis.expire(typingKey, TTL.typing);
        socket.to(`room:${roomId}`).emit(EVENTS.TYPING_UPDATE, {
          roomId, typingUsers: await getTypingUsers(redis, roomId),
        });
      });

      socket.on(EVENTS.TYPING_STOP, async ({ roomId }) => {
        await redis.hDel(keys.roomTyping(roomId), userId);
        socket.to(`room:${roomId}`).emit(EVENTS.TYPING_UPDATE, {
          roomId, typingUsers: await getTypingUsers(redis, roomId),
        });
      });

      // ── Heartbeat ─────────────────────────────────────────────────────────────
      socket.on(EVENTS.HEARTBEAT, async () => {
        await redis.setEx(keys.userOnline(userId), TTL.online, socket.id);
      });

      // ── Disconnect ────────────────────────────────────────────────────────────
      socket.on(EVENTS.DISCONNECT, async (reason) => {
        console.log(`[Socket] ${username} disconnected (${reason})`);
        try {
          await redis.del(keys.userOnline(userId));
          await UserModel.updateOnlineStatus(userId, false);
          const rooms = await RoomModel.getUserRooms(userId);
          for (const room of rooms) {
            await redis.sRem(keys.roomUsers(room.id), userId);
            await redis.hDel(keys.roomTyping(room.id), userId);
          }
          socket.broadcast.emit(EVENTS.USER_OFFLINE, { userId, username });
          broadcastOnlineCount();
        } catch (err) { console.error('[Socket] Disconnect cleanup:', err); }
      });

    } catch (err) {
      console.error('[Socket] Connection setup error:', err);
      socket.emit(EVENTS.ERROR, { message: 'Connection setup failed' });
      socket.disconnect();
    }
  });

  // Expose broadcastProfileUpdate so controllers can call it
  io.broadcastProfileUpdate = broadcastProfileUpdate;

  return io;
};

module.exports = { setupSocketIO, EVENTS };
