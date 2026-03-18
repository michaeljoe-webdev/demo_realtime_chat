/**
 * ChatClient — browser/Node.js Socket.io client example
 * Usage: const client = new ChatClient('http://localhost:3000', token);
 */
class ChatClient {
  constructor(serverUrl, token) {
    this.serverUrl = serverUrl;
    this.token = token;
    this.socket = null;
    this.handlers = {};
  }

  connect() {
    // eslint-disable-next-line no-undef
    this.socket = io(this.serverUrl, {
      auth: { token: this.token },
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      console.log('Connected:', this.socket.id);
      this._startHeartbeat();
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Disconnected:', reason);
      clearInterval(this._heartbeatInterval);
    });

    this.socket.on('message:new', (data) => this._emit('message', data));
    this.socket.on('message:edited', (data) => this._emit('messageEdited', data));
    this.socket.on('message:deleted', (data) => this._emit('messageDeleted', data));
    this.socket.on('typing:update', (data) => this._emit('typingUpdate', data));
    this.socket.on('presence:online', (data) => this._emit('userOnline', data));
    this.socket.on('presence:offline', (data) => this._emit('userOffline', data));
    this.socket.on('room:user_joined', (data) => this._emit('userJoinedRoom', data));
    this.socket.on('room:user_left', (data) => this._emit('userLeftRoom', data));
    this.socket.on('reaction:updated', (data) => this._emit('reactionUpdated', data));

    return this;
  }

  on(event, handler) {
    this.handlers[event] = handler;
    return this;
  }

  _emit(event, data) {
    this.handlers[event]?.(data);
  }

  // Join a room and get initial state
  joinRoom(roomId) {
    return new Promise((resolve, reject) => {
      this.socket.emit('room:join', { roomId }, (res) => {
        res.error ? reject(res.error) : resolve(res);
      });
    });
  }

  leaveRoom(roomId) {
    return new Promise((resolve, reject) => {
      this.socket.emit('room:leave', { roomId }, (res) => {
        res?.error ? reject(res.error) : resolve(res);
      });
    });
  }

  // Send a text message
  sendMessage(roomId, content, options = {}) {
    return new Promise((resolve, reject) => {
      this.socket.emit('message:send', { roomId, content, type: 'text', ...options }, (res) => {
        res.error ? reject(res.error) : resolve(res.message);
      });
    });
  }

  // Send a file message (after uploading via REST API)
  sendFile(roomId, { fileUrl, fileName, fileSize, fileMimeType }) {
    const type = fileMimeType?.startsWith('image/') ? 'image' : 'file';
    return new Promise((resolve, reject) => {
      this.socket.emit('message:send', {
        roomId, type, fileUrl, fileName, fileSize, fileMimeType,
      }, (res) => {
        res.error ? reject(res.error) : resolve(res.message);
      });
    });
  }

  editMessage(messageId, content) {
    return new Promise((resolve, reject) => {
      this.socket.emit('message:edit', { messageId, content }, (res) => {
        res.error ? reject(res.error) : resolve(res.message);
      });
    });
  }

  deleteMessage(messageId) {
    return new Promise((resolve, reject) => {
      this.socket.emit('message:delete', { messageId }, (res) => {
        res?.error ? reject(res.error) : resolve(true);
      });
    });
  }

  addReaction(messageId, emoji, roomId) {
    return new Promise((resolve, reject) => {
      this.socket.emit('reaction:add', { messageId, emoji, roomId }, (res) => {
        res?.error ? reject(res.error) : resolve(res.reactions);
      });
    });
  }

  startTyping(roomId) {
    this.socket.emit('typing:start', { roomId });
  }

  stopTyping(roomId) {
    this.socket.emit('typing:stop', { roomId });
  }

  disconnect() {
    clearInterval(this._heartbeatInterval);
    this.socket?.disconnect();
  }

  _startHeartbeat() {
    this._heartbeatInterval = setInterval(() => {
      this.socket.emit('heartbeat');
    }, 30000);
  }
}

// ── REST API helpers ────────────────────────────────────────────────────
async function apiRequest(url, method, body, token) {
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

async function uploadFile(serverUrl, token, file, roomId) {
  const formData = new FormData();
  formData.append('file', file);
  if (roomId) formData.append('roomId', roomId);

  const res = await fetch(`${serverUrl}/api/v1/files/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  return res.json();
}

// ── Example Usage ───────────────────────────────────────────────────────
/*
const SERVER = 'http://localhost:3000';

// 1. Register
const { user, token } = await apiRequest(`${SERVER}/api/v1/auth/register`, 'POST', {
  username: 'alice', email: 'alice@example.com', password: 'secret123',
});

// 2. Connect via WebSocket
const client = new ChatClient(SERVER, token)
  .connect()
  .on('message', ({ message }) => console.log('New message:', message.content))
  .on('typingUpdate', ({ typingUsers }) => console.log('Typing:', typingUsers))
  .on('userOnline', ({ username }) => console.log(`${username} is online`));

// 3. Join a room
const { room, messages } = await client.joinRoom('room-id-here');

// 4. Send a message
const msg = await client.sendMessage('room-id-here', 'Hello world!');

// 5. Upload and send a file
const { file } = await uploadFile(SERVER, token, fileInput.files[0], 'room-id-here');
await client.sendFile('room-id-here', file);

// 6. React to a message
await client.addReaction(msg.id, '👍', 'room-id-here');

// 7. Typing indicator
client.startTyping('room-id-here');
setTimeout(() => client.stopTyping('room-id-here'), 2000);
*/

module.exports = { ChatClient, apiRequest, uploadFile };
