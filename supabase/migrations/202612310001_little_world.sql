-- Sign-in handed over from Our Little World, and the one list each pair shares.
ALTER TABLE users DROP CONSTRAINT users_auth_provider_check;
ALTER TABLE users ADD CONSTRAINT users_auth_provider_check
  CHECK (auth_provider IN ('credentials', 'line', 'discord', 'google', 'world', 'multiple'));
ALTER TABLE oauth_identities DROP CONSTRAINT oauth_identities_provider_check;
ALTER TABLE oauth_identities ADD CONSTRAINT oauth_identities_provider_check
  CHECK (provider IN ('line', 'discord', 'google', 'world'));
CREATE TABLE world_lists (
  world_id uuid PRIMARY KEY,
  list_id uuid NOT NULL UNIQUE REFERENCES lists(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE world_lists ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON world_lists FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON world_lists FROM authenticated;
  END IF;
END $$;
