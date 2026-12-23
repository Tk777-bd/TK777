-- TK777 PostgreSQL compatibility and query indexes.
-- Safe to re-run. Applies only to the isolated tk777_live schema.
-- A push of this file also starts a keyset-paginated D1 snapshot for reconciliation.

-- Keep D1's UTC text timestamp format for defaults on text columns.
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT table_name,column_name
    FROM information_schema.columns
    WHERE table_schema='tk777_live'
      AND data_type='text'
      AND column_default='CURRENT_TIMESTAMP'
  LOOP
    EXECUTE format(
      'ALTER TABLE tk777_live.%I ALTER COLUMN %I SET DEFAULT to_char(CURRENT_TIMESTAMP, %L)',
      c.table_name,c.column_name,'YYYY-MM-DD HH24:MI:SS'
    );
  END LOOP;
END
$$;

-- Cover foreign-key lookups reported by the Supabase performance advisor.
CREATE INDEX IF NOT EXISTS idx_games_category_id
  ON tk777_live.games(category_id);
CREATE INDEX IF NOT EXISTS idx_rebate_claims_user_id
  ON tk777_live.rebate_claims(user_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer_user_id
  ON tk777_live.referrals(referrer_user_id);

-- users_email_key already enforces the same unique constraint; remove the duplicate index.
DROP INDEX IF EXISTS tk777_live.idx_users_email;
