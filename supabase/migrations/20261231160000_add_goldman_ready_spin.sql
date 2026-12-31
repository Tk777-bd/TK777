CREATE TABLE IF NOT EXISTS tk777_live.goldman_ready (
  user_id TEXT PRIMARY KEY,
  grid_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT to_char(CURRENT_TIMESTAMP,'YYYY-MM-DD HH24:MI:SS')
);

GRANT SELECT, INSERT, UPDATE, DELETE ON tk777_live.goldman_ready TO tk777_worker;
