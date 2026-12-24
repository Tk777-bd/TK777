ALTER TABLE tk777_live.mission_claims ENABLE ROW LEVEL SECURITY;

CREATE POLICY tk777_worker_access
  ON tk777_live.mission_claims
  AS PERMISSIVE
  FOR ALL
  TO tk777_worker
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE
  ON tk777_live.mission_claims
  TO tk777_worker;
