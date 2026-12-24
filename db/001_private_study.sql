-- Run once using the Neon owner role in the intended production database.
CREATE TABLE IF NOT EXISTS learning_snapshots (
  owner_id text PRIMARY KEY CHECK (owner_id ~ '^[0-9]+$'),
  data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  revision integer NOT NULL CHECK (revision > 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON learning_snapshots FROM PUBLIC;
-- Create a separate login role through Neon with a securely generated password.
-- If called study_app, grant only these privileges:
-- GRANT USAGE ON SCHEMA public TO study_app;
-- GRANT SELECT, INSERT, UPDATE ON learning_snapshots TO study_app;
