ALTER TABLE tk777_live.users
  ADD COLUMN IF NOT EXISTS last_login_at TEXT NOT NULL DEFAULT '';

ALTER TABLE tk777_live.users
  ADD COLUMN IF NOT EXISTS last_login_device TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS tk777_live.mission_claims (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES tk777_live.users(id) ON DELETE CASCADE,
  mission_key TEXT NOT NULL,
  period_key TEXT NOT NULL,
  amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS'),
  CONSTRAINT mission_claims_user_mission_period_key UNIQUE (user_id, mission_key, period_key)
);

CREATE INDEX IF NOT EXISTS idx_mission_claims_user_created
  ON tk777_live.mission_claims(user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON tk777_live.mission_claims TO tk777_worker;
