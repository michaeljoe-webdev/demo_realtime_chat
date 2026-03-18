require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const { pool, testConnection } = require('../../config/database');
const { AVATAR_CATALOGUE } = require('./avatars');

const migrations = [
  // ── avatar_catalogue ──────────────────────────────────────────────────────
  // Fixed set of avatar options — avatarId + label + category + svg (the image)
  `CREATE TABLE IF NOT EXISTS avatar_catalogue (
    id          VARCHAR(40)  PRIMARY KEY,
    label       VARCHAR(100) NOT NULL,
    category    VARCHAR(40)  NOT NULL,
    svg         MEDIUMTEXT   NOT NULL,
    sort_order  INT          DEFAULT 0,
    created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_category (category)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  // ── users ─────────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS users (
    id            VARCHAR(36)  PRIMARY KEY DEFAULT (UUID()),
    username      VARCHAR(50)  UNIQUE NOT NULL,
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_id     VARCHAR(40)  DEFAULT NULL,
    avatar_bg     VARCHAR(20)  DEFAULT '#5b6af0',
    bio           TEXT         DEFAULT NULL,
    is_online     BOOLEAN      DEFAULT FALSE,
    last_seen     TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (avatar_id) REFERENCES avatar_catalogue(id) ON DELETE SET NULL,
    INDEX idx_username (username),
    INDEX idx_email (email)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  // ── rooms ─────────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS rooms (
    id          VARCHAR(36)  PRIMARY KEY DEFAULT (UUID()),
    name        VARCHAR(100) NOT NULL,
    description TEXT         DEFAULT NULL,
    type        ENUM('public','private','direct') DEFAULT 'public',
    created_by  VARCHAR(36)  NOT NULL,
    max_members INT          DEFAULT 500,
    is_archived BOOLEAN      DEFAULT FALSE,
    created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_type (type),
    INDEX idx_created_by (created_by)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  // ── room_members ──────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS room_members (
    id           VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    room_id      VARCHAR(36) NOT NULL,
    user_id      VARCHAR(36) NOT NULL,
    role         ENUM('owner','admin','member') DEFAULT 'member',
    joined_at    TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    last_read_at TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    is_muted     BOOLEAN     DEFAULT FALSE,
    UNIQUE KEY unique_room_user (room_id, user_id),
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_room_id (room_id),
    INDEX idx_user_id (user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  // ── messages ──────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS messages (
    id            VARCHAR(36)  PRIMARY KEY DEFAULT (UUID()),
    room_id       VARCHAR(36)  NOT NULL,
    user_id       VARCHAR(36)  NOT NULL,
    content       TEXT         DEFAULT NULL,
    type          ENUM('text','file','image','system') DEFAULT 'text',
    file_url      VARCHAR(500) DEFAULT NULL,
    file_name     VARCHAR(255) DEFAULT NULL,
    file_size     INT          DEFAULT NULL,
    file_mime_type VARCHAR(100) DEFAULT NULL,
    reply_to      VARCHAR(36)  DEFAULT NULL,
    is_edited     BOOLEAN      DEFAULT FALSE,
    is_deleted    BOOLEAN      DEFAULT FALSE,
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id)  REFERENCES rooms(id)    ON DELETE CASCADE,
    FOREIGN KEY (user_id)  REFERENCES users(id)    ON DELETE CASCADE,
    FOREIGN KEY (reply_to) REFERENCES messages(id) ON DELETE SET NULL,
    INDEX idx_room_created (room_id, created_at),
    INDEX idx_user_id (user_id),
    FULLTEXT INDEX idx_content (content)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  // ── message_reactions ────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS message_reactions (
    id          VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    message_id  VARCHAR(36) NOT NULL,
    user_id     VARCHAR(36) NOT NULL,
    emoji       VARCHAR(10) NOT NULL,
    created_at  TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_reaction (message_id, user_id, emoji),
    FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
    INDEX idx_message_id (message_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  // ── files ─────────────────────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS files (
    id            VARCHAR(36)  PRIMARY KEY DEFAULT (UUID()),
    original_name VARCHAR(255) NOT NULL,
    stored_name   VARCHAR(255) NOT NULL,
    mime_type     VARCHAR(100) NOT NULL,
    size          INT          NOT NULL,
    url           VARCHAR(500) NOT NULL,
    uploaded_by   VARCHAR(36)  NOT NULL,
    room_id       VARCHAR(36)  DEFAULT NULL,
    message_id    VARCHAR(36)  DEFAULT NULL,
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_uploaded_by (uploaded_by),
    INDEX idx_room_id (room_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

async function seedAvatarCatalogue() {
  console.log('[Migration] Seeding avatar_catalogue…');
  for (let i = 0; i < AVATAR_CATALOGUE.length; i++) {
    const av = AVATAR_CATALOGUE[i];
    await pool.query(
      `INSERT INTO avatar_catalogue (id, label, category, svg, sort_order)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE label=VALUES(label), svg=VALUES(svg)`,
      [av.id, av.label, av.category, av.svg, i]
    );
  }
  console.log(`[Migration] ✓ ${AVATAR_CATALOGUE.length} avatars seeded`);
}

const runMigrations = async () => {
  await testConnection();
  console.log('[Migration] Running migrations…\n');

  for (let i = 0; i < migrations.length; i++) {
    try {
      await pool.query(migrations[i]);
      const t = migrations[i].match(/CREATE TABLE IF NOT EXISTS (\w+)/)?.[1];
      console.log(`[Migration] ✓ Table '${t}' ready`);
    } catch (err) {
      console.error(`[Migration] ✗ #${i+1} failed:`, err.message);
      process.exit(1);
    }
  }

  await seedAvatarCatalogue();
  console.log('\n[Migration] All done!');
  process.exit(0);
};

runMigrations();
