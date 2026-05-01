-- NeuralVault PostgreSQL Schema
-- Run: psql -U postgres -d neuralvault -f schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users
CREATE TABLE IF NOT EXISTS users (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  username        VARCHAR(30)   NOT NULL UNIQUE,
  email           VARCHAR(100)  NOT NULL UNIQUE,
  password_hash   TEXT          NOT NULL,
  is_locked       BOOLEAN       NOT NULL DEFAULT FALSE,
  login_attempts  INT           NOT NULL DEFAULT 0,
  last_login      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email    ON users(email);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS users_updated_at ON users;
CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

-- Audit Log
CREATE TABLE IF NOT EXISTS audit_log (
  id         BIGSERIAL     PRIMARY KEY,
  user_id    UUID          REFERENCES users(id) ON DELETE SET NULL,
  action     VARCHAR(50)   NOT NULL,
  ip         INET,
  metadata   JSONB,
  created_at TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_user   ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log(action);
CREATE INDEX IF NOT EXISTS idx_audit_ts     ON audit_log(created_at DESC);
