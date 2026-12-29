CREATE TABLE tk777_live.user_push_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES tk777_live.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS')
);

ALTER TABLE tk777_live.user_push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tk777_worker_access ON tk777_live.user_push_subscriptions
  AS PERMISSIVE FOR ALL TO tk777_worker USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE
  ON tk777_live.user_push_subscriptions TO tk777_worker;

CREATE TABLE tk777_live.user_notifications (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT to_char(CURRENT_TIMESTAMP, 'YYYY-MM-DD HH24:MI:SS')
);

ALTER TABLE tk777_live.user_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY tk777_worker_access ON tk777_live.user_notifications
  AS PERMISSIVE FOR ALL TO tk777_worker USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE
  ON tk777_live.user_notifications TO tk777_worker;
