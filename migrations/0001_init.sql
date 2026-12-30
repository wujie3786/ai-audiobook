-- The site's own tables. Applied with:
--   npx wrangler d1 migrations apply <DB> --env preview --remote
--   npx wrangler d1 migrations apply <DB> --env production --remote

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  site_version_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shipsite_paywall_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  where_ TEXT,
  props TEXT,
  site_version_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shipsite_checkout_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  where_ TEXT,
  props TEXT,
  site_version_id TEXT,
  created_at TEXT NOT NULL
);
