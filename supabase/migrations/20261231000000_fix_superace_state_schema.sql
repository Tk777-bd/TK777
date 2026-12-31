ALTER TABLE tk777_live.superace_state
  ADD COLUMN IF NOT EXISTS free_spin_pending_win BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS free_spin_refund BIGINT NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS superace_one_processing_per_user
  ON tk777_live.superace_requests(user_id)
  WHERE status = 'processing';

GRANT SELECT, INSERT, UPDATE, DELETE ON tk777_live.superace_state TO tk777_worker;
GRANT SELECT, INSERT, UPDATE, DELETE ON tk777_live.superace_requests TO tk777_worker;
