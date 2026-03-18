/**
 * migrate_patch.js
 * ─────────────────────────────────────────────────────────────
 * Run this ONCE on an existing database to apply the avatar
 * system changes without wiping existing data.
 *
 * Usage:  node src/utils/migrate_patch.js
 *
 * Safe to re-run — every step uses IF NOT EXISTS / ON DUPLICATE KEY.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const { pool, testConnection } = require('../../config/database');
const { AVATAR_CATALOGUE } = require('./avatars');

async function run() {
  await testConnection();
  console.log('\n[Patch] Starting avatar system migration…\n');

  // ── 1. Create avatar_catalogue table ──────────────────────────────────────
  await step('Create avatar_catalogue table',
    `CREATE TABLE IF NOT EXISTS avatar_catalogue (
      id         VARCHAR(40)  PRIMARY KEY,
      label      VARCHAR(100) NOT NULL,
      category   VARCHAR(40)  NOT NULL,
      svg        MEDIUMTEXT   NOT NULL,
      sort_order INT          DEFAULT 0,
      created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_category (category)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  // ── 2. Seed avatar catalogue ───────────────────────────────────────────────
  console.log('[Patch] Seeding avatar_catalogue…');
  for (let i = 0; i < AVATAR_CATALOGUE.length; i++) {
    const av = AVATAR_CATALOGUE[i];
    await pool.query(
      `INSERT INTO avatar_catalogue (id, label, category, svg, sort_order)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE label=VALUES(label), svg=VALUES(svg), sort_order=VALUES(sort_order)`,
      [av.id, av.label, av.category, av.svg, i]
    );
  }
  console.log(`[Patch] ✓ ${AVATAR_CATALOGUE.length} avatars seeded\n`);

  // ── 3. Add avatar_id column to users (safe — only if missing) ─────────────
  await alterColumn('users', 'avatar_id',
    `ALTER TABLE users ADD COLUMN avatar_id VARCHAR(40) DEFAULT NULL AFTER bio`
  );

  // ── 4. Add avatar_bg column to users ──────────────────────────────────────
  await alterColumn('users', 'avatar_bg',
    `ALTER TABLE users ADD COLUMN avatar_bg VARCHAR(20) DEFAULT '#5b6af0' AFTER avatar_id`
  );

  // ── 5. Add FK avatar_id → avatar_catalogue (only if not already there) ────
  const [fkRows] = await pool.query(
    `SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME   = 'users'
       AND COLUMN_NAME  = 'avatar_id'
       AND REFERENCED_TABLE_NAME = 'avatar_catalogue'`
  );
  if (fkRows.length === 0) {
    await step('Add FK users.avatar_id → avatar_catalogue',
      `ALTER TABLE users
       ADD CONSTRAINT fk_users_avatar_id
       FOREIGN KEY (avatar_id) REFERENCES avatar_catalogue(id) ON DELETE SET NULL`
    );
  } else {
    console.log('[Patch] ✓ FK users.avatar_id already exists — skip');
  }

  // ── 6. Drop old avatar_url column if still present ────────────────────────
  const [urlCol] = await pool.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME   = 'users'
       AND COLUMN_NAME  = 'avatar_url'`
  );
  if (urlCol.length > 0) {
    await step('Drop obsolete users.avatar_url column',
      `ALTER TABLE users DROP COLUMN avatar_url`
    );
  } else {
    console.log('[Patch] ✓ users.avatar_url already removed — skip');
  }

  console.log('\n[Patch] ✅  All done — restart your server and you\'re good to go.\n');
  process.exit(0);
}

// ── Helpers ──────────────────────────────────────────────────────────────────

async function step(name, sql) {
  try {
    await pool.query(sql);
    console.log(`[Patch] ✓ ${name}`);
  } catch (err) {
    // 1060 = duplicate column, 1826 = duplicate FK name
    if (err.errno === 1060 || err.errno === 1826) {
      console.log(`[Patch] ✓ ${name} — already applied, skipping`);
    } else {
      console.error(`[Patch] ✗ ${name}: ${err.message}`);
      throw err;
    }
  }
}

async function alterColumn(table, column, sql) {
  const [cols] = await pool.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME   = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  if (cols.length > 0) {
    console.log(`[Patch] ✓ ${table}.${column} already exists — skip`);
  } else {
    await step(`Add ${table}.${column}`, sql);
  }
}

run().catch(err => {
  console.error('[Patch] Fatal error:', err.message);
  process.exit(1);
});
