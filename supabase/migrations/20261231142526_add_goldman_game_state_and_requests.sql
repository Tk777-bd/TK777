CREATE TABLE IF NOT EXISTS tk777_live.goldman_state (
  user_id TEXT PRIMARY KEY,
  free_spins INTEGER NOT NULL DEFAULT 0,
  bet_amount INTEGER NOT NULL DEFAULT 10
);

CREATE TABLE IF NOT EXISTS tk777_live.goldman_requests (
  user_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  status TEXT NOT NULL,
  response_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, request_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS goldman_one_processing_per_user
  ON tk777_live.goldman_requests(user_id)
  WHERE status = 'processing';

GRANT SELECT, INSERT, UPDATE, DELETE ON tk777_live.goldman_state TO tk777_worker;
GRANT SELECT, INSERT, UPDATE, DELETE ON tk777_live.goldman_requests TO tk777_worker;
