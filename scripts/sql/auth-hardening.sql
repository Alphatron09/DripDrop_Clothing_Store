-- Authentication hardening migration
-- Run with: psql -U <user> -d <db> -f scripts/sql/auth-hardening.sql

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS name VARCHAR(120) NOT NULL DEFAULT '';

-- Normalize legacy role naming.
UPDATE users
SET role = 'user'
WHERE role = 'customer';

-- Ensure bcrypt hash placeholder exists for records that have null passwords.
-- Generated with bcrypt salt rounds = 10 for "reset-me-now".
UPDATE users
SET password = '$2a$10$PzrCYEfY3K1pkJXFWPbQNuV4O77MjYlZRd4PS1J/l6cNcyeZ8QyTy'
WHERE password IS NULL OR password = '';

ALTER TABLE users
  ALTER COLUMN password SET NOT NULL,
  ALTER COLUMN role SET DEFAULT 'user',
  ALTER COLUMN role SET NOT NULL,
  ALTER COLUMN created_at SET NOT NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_role_check'
      AND conrelid = 'users'::regclass
  ) THEN
    ALTER TABLE users DROP CONSTRAINT users_role_check;
  END IF;
END $$;

ALTER TABLE users
  ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'));

