-- 分数册账本库（Cloudflare D1 / SQLite）
-- 约束：本库不得出现学生姓名、分数、评语等任何个人信息

CREATE TABLE IF NOT EXISTS tokens (
  id            TEXT PRIMARY KEY,
  token_hash    TEXT NOT NULL UNIQUE,
  recovery_hash TEXT,
  status        INTEGER NOT NULL DEFAULT 1,
  created_at    INTEGER NOT NULL,
  last_seen_at  INTEGER
);

CREATE TABLE IF NOT EXISTS redeem_codes (
  id          TEXT PRIMARY KEY,
  code        TEXT NOT NULL UNIQUE,
  batch       TEXT NOT NULL,
  plan_type   INTEGER NOT NULL,
  status      INTEGER NOT NULL DEFAULT 0,
  token_id    TEXT,
  redeemed_at INTEGER,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_code_status ON redeem_codes(code, status);

CREATE TABLE IF NOT EXISTS entitlements (
  id          TEXT PRIMARY KEY,
  token_id    TEXT NOT NULL,
  plan_type   INTEGER NOT NULL,
  class_quota INTEGER NOT NULL,
  starts_at   INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  status      INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_ent_token ON entitlements(token_id, status, expires_at);

CREATE TABLE IF NOT EXISTS orders (
  id           TEXT PRIMARY KEY,
  channel      INTEGER NOT NULL,
  external_no  TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  plan_type    INTEGER NOT NULL,
  status       INTEGER NOT NULL DEFAULT 0,
  created_at   INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_order_ext ON orders(channel, external_no);

CREATE TABLE IF NOT EXISTS events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  token_id   TEXT,
  name       TEXT NOT NULL,
  path       TEXT,
  props      TEXT,
  created_at INTEGER NOT NULL
);
