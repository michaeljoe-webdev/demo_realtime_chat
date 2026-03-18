# Real-Time Chat Application

A full-stack real-time chat application with Socket.io, Node.js, Express, Redis, MySQL, and a Python Flask frontend proxy.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Browser (Client)                             │
│         http://localhost:5000 (Flask UI Server)                     │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                    ┌──────────┴──────────┐
                    │   Flask Proxy UI    │
                    │  (chat-ui/server.py) │
                    └──────────┬──────────┘
                               │
         ┌─────────────────────┼─────────────────────┐
         │                     │                     │
         │         ┌──────────┴──────────┐         │
         │         │   Node.js Backend    │         │
         │         │   (Express + Socket) │         │
         │         │   Port: 3000         │         │
         │         └──────────┬──────────┘         │
         │                    │                     │
         │      ┌─────────────┼─────────────┐      │
         │      │             │             │      │
         │  ┌───┴───┐    ┌────┴────┐   ┌────┴────┐  │
         │  │ MySQL │    │  Redis  │   │Uploads  │  │
         │  │ :3306 │    │ :6379   │   │  Dir    │  │
         │  └───────┘    └─────────┘   └─────────┘  │
         │                                           │
         │     Direct WebSocket (Socket.io)         │
         └───────────────────────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Backend** | Node.js, Express.js |
| **Real-time** | Socket.io |
| **Database** | MySQL (via mysql2) |
| **Cache/Session** | Redis |
| **Authentication** | JWT, bcryptjs |
| **Frontend UI Server** | Python Flask |
| **Frontend Client** | Vanilla JS, HTML, CSS |

## Project Structure

```
demo_realtime_chat/
├── .env                    # Environment variables
├── .gitignore              # Git ignore rules
├── package.json            # Node.js dependencies
├── README.md               # This file
│
├── config/                 # Configuration files
│   ├── database.js         # MySQL connection pool
│   └── redis.js            # Redis client & key helpers
│
├── src/                   # Node.js backend source
│   ├── server.js           # Express + Socket.io entry point
│   │
│   ├── controllers/        # Request handlers
│   │   ├── authController.js    # Auth: register, login, logout, profile
│   │   ├── roomController.js    # Room CRUD, members, messages
│   │   └── fileController.js    # File upload handling
│   │
│   ├── middleware/         # Express middleware
│   │   └── auth.js         # JWT auth & Socket.io auth
│   │
│   ├── models/            # Database models
│   │   ├── Message.js      # Message CRUD, reactions, search
│   │   ├── Room.js         # Room CRUD, membership, permissions
│   │   └── User.js         # User CRUD, profile, search
│   │
│   ├── routes/            # Express router definitions
│   │   └── index.js        # All API routes
│   │
│   ├── socket/            # Socket.io event handlers
│   │   └── index.js        # Real-time events (join, leave, message, typing)
│   │
│   └── utils/             # Utilities
│       ├── avatars.js           # Avatar catalogue (SVG data)
│       ├── client.js            # API client helpers
│       ├── migrate.js           # Database migrations
│       └── migrate_patch.js     # Migration patches
│
├── chat-ui/               # Python Flask UI server
│   ├── .env               # Flask configuration
│   ├── .env.example       # Example Flask config
│   ├── server.py          # Flask app + REST proxy
│   ├── requirements.txt    # Python dependencies
│   ├── static/            # Frontend assets
│   │   ├── app.js         # Client-side Socket.io + API code
│   │   └── style.css      # UI styles
│   └── templates/
│       └── index.html     # Main HTML template
│
└── uploads/               # Uploaded files directory
    └── .gitkeep          # Preserves directory in git
```

## Features

### Authentication
- User registration with username, email, password
- Login with JWT token generation
- Token stored in Redis for session management
- Socket.io authentication via JWT

### Rooms
- Create public/private rooms
- Join/leave rooms
- Room membership management (owner, admin, member)
- Mute members (owner/admin)
- Room rename and delete

### Messaging
- Real-time message sending via Socket.io
- Message editing and soft deletion
- Message reactions (emoji)
- Reply to messages
- Message search within rooms

### Typing Indicators
- Real-time typing status
- User presence (online/offline)

### File Uploads
- File upload support via Multer
- Image, PDF, and generic file types
- Uploaded files served statically

### User Profiles
- Custom avatars (SVG-based catalogue)
- Avatar background color customization
- Username and bio updates

## Getting Started

### Prerequisites

| Software | Version |
|----------|---------|
| Node.js | 18+ |
| MySQL   | 8.0+ |
| Redis   | 7.0+ |
| Python  | 3.9+ |
| pip     | Latest |

### 1. Database Setup

Create a MySQL database:

```sql
CREATE DATABASE chatapp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend Setup

```bash
# Navigate to project root
cd demo_realtime_chat

# Install Node.js dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your database/Redis credentials
# See .env.example for required variables
```

### 3. Run Database Migrations

```bash
npm run migrate
```

This creates all required tables:
- `users` - User accounts
- `rooms` - Chat rooms
- `room_members` - Room membership with roles
- `messages` - Chat messages
- `message_reactions` - Emoji reactions
- `avatar_catalogue` - Available avatars
- `files` - Uploaded file metadata

### 4. Start the Backend

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

The backend runs on `http://localhost:3000`

### 5. Start the Frontend

```bash
# Navigate to chat-ui
cd chat-ui

# Install Python dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env

# Edit .env with:
# NODE_BACKEND_URL=http://localhost:3000

# Run Flask server
python server.py
```

The frontend runs on `http://localhost:5000`

## Environment Variables

### Backend (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `DB_HOST` | MySQL host | localhost |
| `DB_PORT` | MySQL port | 3306 |
| `DB_USER` | MySQL user | root |
| `DB_PASSWORD` | MySQL password | (empty) |
| `DB_NAME` | Database name | chatapp |
| `REDIS_HOST` | Redis host | localhost |
| `REDIS_PORT` | Redis port | 6379 |
| `REDIS_PASSWORD` | Redis password | (empty) |
| `JWT_SECRET` | JWT signing secret | (required) |
| `JWT_EXPIRES_IN` | Token expiry | 7d |
| `CORS_ORIGIN` | Allowed CORS origins | * |
| `UPLOAD_DIR` | Upload directory | uploads |

### Frontend (chat-ui/.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_BACKEND_URL` | Backend URL | http://localhost:3000 |
| `FLASK_PORT` | Flask port | 5000 |
| `FLASK_DEBUG` | Debug mode | true |
| `APP_NAME` | Application name | HOME |
| `APP_VERSION` | Version string | v1.0 |

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login user |
| POST | `/api/v1/auth/logout` | Logout user |
| GET | `/api/v1/auth/me` | Get current user |
| PATCH | `/api/v1/auth/avatar` | Update avatar |
| PATCH | `/api/v1/auth/nickname` | Update username |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/users/search?q=` | Search users |
| GET | `/api/v1/users/:userId` | Get user by ID |
| GET | `/api/v1/users/online/count` | Get online count |

### Rooms
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/rooms` | Get public rooms |
| GET | `/api/v1/rooms/me` | Get user's rooms |
| POST | `/api/v1/rooms` | Create room |
| GET | `/api/v1/rooms/:roomId` | Get room details |
| POST | `/api/v1/rooms/:roomId/join` | Join room |
| DELETE | `/api/v1/rooms/:roomId/leave` | Leave room |
| DELETE | `/api/v1/rooms/:roomId` | Delete room |
| PATCH | `/api/v1/rooms/:roomId` | Rename room |
| GET | `/api/v1/rooms/:roomId/members` | Get members |
| POST | `/api/v1/rooms/:roomId/members` | Add member |
| DELETE | `/api/v1/rooms/:roomId/members/:userId` | Remove member |
| PATCH | `/api/v1/rooms/:roomId/members/:userId/mute` | Mute member |

### Messages
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/rooms/:roomId/messages` | Get messages |
| GET | `/api/v1/rooms/:roomId/messages/search?q=` | Search messages |

### Files
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/files/upload` | Upload file |

### Avatars
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/avatars` | Get avatar catalogue |

## Socket.io Events

### Connection
| Event | Description |
|-------|-------------|
| `connect` | User connected |
| `disconnect` | User disconnected |

### Rooms
| Event | Direction | Description |
|-------|-----------|-------------|
| `room:join` | Client → Server | Join a room |
| `room:leave` | Client → Server | Leave a room |
| `room:create` | Client → Server | Create a room |
| `room:delete` | Client → Server | Delete a room |
| `room:rename` | Client → Server | Rename a room |
| `room:user_joined` | Server → Client | User joined |
| `room:user_left` | Server → Client | User left |
| `room:created` | Server → Client | Room created |
| `room:deleted` | Server → Client | Room deleted |
| `room:renamed` | Server → Client | Room renamed |

### Messages
| Event | Direction | Description |
|-------|-----------|-------------|
| `message:send` | Client → Server | Send message |
| `message:new` | Server → Client | New message |
| `message:edit` | Client → Server | Edit message |
| `message:edited` | Server → Client | Message edited |
| `message:delete` | Client → Server | Delete message |
| `message:deleted` | Server → Client | Message deleted |

### Reactions
| Event | Direction | Description |
|-------|-----------|-------------|
| `reaction:add` | Client → Server | Add reaction |
| `reaction:updated` | Server → Client | Reactions updated |

### Typing
| Event | Direction | Description |
|-------|-----------|-------------|
| `typing:start` | Client → Server | Start typing |
| `typing:stop` | Client → Server | Stop typing |
| `typing:update` | Server → Client | Typing status |

### Presence
| Event | Direction | Description |
|-------|-----------|-------------|
| `presence:online` | Server → Client | User online |
| `presence:offline` | Server → Client | User offline |
| `system:online_count` | Server → Client | Online count |

## Database Schema

### users
| Column | Type | Description |
|--------|------|-------------|
| id | VARCHAR(36) | Primary key (UUID) |
| username | VARCHAR(50) | Unique username |
| email | VARCHAR(255) | Unique email |
| password_hash | VARCHAR(255) | Bcrypt hash |
| avatar_id | VARCHAR(40) | Selected avatar |
| avatar_bg | VARCHAR(20) | Avatar background color |
| bio | TEXT | User bio |
| is_online | BOOLEAN | Online status |
| last_seen | TIMESTAMP | Last seen time |

### rooms
| Column | Type | Description |
|--------|------|-------------|
| id | VARCHAR(36) | Primary key (UUID) |
| name | VARCHAR(100) | Room name |
| description | TEXT | Room description |
| type | ENUM | public, private, direct |
| created_by | VARCHAR(36) | Owner user ID |
| is_archived | BOOLEAN | Archive status |

### room_members
| Column | Type | Description |
|--------|------|-------------|
| room_id | VARCHAR(36) | Room ID |
| user_id | VARCHAR(36) | User ID |
| role | ENUM | owner, admin, member |
| is_muted | BOOLEAN | Mute status |

### messages
| Column | Type | Description |
|--------|------|-------------|
| id | VARCHAR(36) | Primary key (UUID) |
| room_id | VARCHAR(36) | Room ID |
| user_id | VARCHAR(36) | Sender ID |
| content | TEXT | Message content |
| type | ENUM | text, file, image, system |
| file_url | VARCHAR(500) | File URL |
| is_edited | BOOLEAN | Edit status |
| is_deleted | BOOLEAN | Soft delete |

## Development

### Running Tests
```bash
# Tests not yet implemented
```

### Code Style
- ES6+ JavaScript
- Async/await for async operations
- MySQL connection pooling
- Redis for session caching

## License

ISC
