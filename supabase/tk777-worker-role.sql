-- TK777 Worker database role for Cloudflare Hyperdrive.
-- Run in Supabase SQL Editor only after replacing the password placeholder below.
-- Use a long random alphanumeric password and do not send it in chat.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tk777_worker') THEN
    CREATE ROLE tk777_worker LOGIN;
  END IF;
END
$$;

ALTER ROLE tk777_worker WITH LOGIN PASSWORD 'REPLACE_WITH_YOUR_OWN_LONG_RANDOM_PASSWORD';
ALTER ROLE tk777_worker SET search_path = tk777_live, public;

GRANT CONNECT ON DATABASE postgres TO tk777_worker;
GRANT USAGE ON SCHEMA tk777_live TO tk777_worker;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA tk777_live TO tk777_worker;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA tk777_live TO tk777_worker;

GRANT EXECUTE ON FUNCTION tk777_live.trg_rebate_on_game_round() TO tk777_worker;
GRANT EXECUTE ON FUNCTION tk777_live.trg_signup_bonus_turnover_on_game_round() TO tk777_worker;
GRANT EXECUTE ON FUNCTION tk777_live.trg_deposit_turnover_on_game_round() TO tk777_worker;
GRANT EXECUTE ON FUNCTION tk777_live.trg_referral_reward_on_turnover() TO tk777_worker;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA tk777_live
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tk777_worker;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA tk777_live
  GRANT USAGE, SELECT ON SEQUENCES TO tk777_worker;

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'tk777_live' LOOP
    EXECUTE format('DROP POLICY IF EXISTS tk777_worker_access ON tk777_live.%I', t.tablename);
    EXECUTE format(
      'CREATE POLICY tk777_worker_access ON tk777_live.%I FOR ALL TO tk777_worker USING (true) WITH CHECK (true)',
      t.tablename
    );
  END LOOP;
END
$$;
