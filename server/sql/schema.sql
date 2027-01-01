-- Khetrakshak AI PostgreSQL schema (compatible with Supabase PostgreSQL, Neon, and standard PostgreSQL 14+)
-- Safe to run repeatedly (idempotent CREATE TABLE / INDEX IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  state TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  village TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NULL,
  longitude DOUBLE PRECISION NULL,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx
  ON users (LOWER(TRIM(email)));

CREATE TABLE IF NOT EXISTS farms (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  village TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  size_acres DOUBLE PRECISION NULL,
  soil_type TEXT NOT NULL DEFAULT 'Loam',
  irrigation_type TEXT NOT NULL DEFAULT 'Drip',
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS farms_user_id_idx ON farms (user_id);

CREATE TABLE IF NOT EXISTS crops (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id TEXT NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  variety TEXT NOT NULL DEFAULT '',
  sowing_date TEXT NOT NULL,
  growth_stage TEXT NOT NULL,
  area_acres DOUBLE PRECISION NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS crops_user_id_idx ON crops (user_id);
CREATE INDEX IF NOT EXISTS crops_farm_id_idx ON crops (farm_id);

CREATE TABLE IF NOT EXISTS disease_reports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id TEXT NULL,
  crop_id TEXT NULL,
  crop_name TEXT NOT NULL,
  image_filename TEXT NOT NULL,
  image_mime_type TEXT NOT NULL,
  image_size_bytes INTEGER NOT NULL,
  user_description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  result_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS disease_reports_user_id_idx ON disease_reports (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS frost_reports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id TEXT NOT NULL,
  crop_id TEXT NOT NULL,
  farm_name TEXT NOT NULL,
  crop_name TEXT NOT NULL,
  growth_stage TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  risk_level TEXT NOT NULL,
  min_forecast_temp_c DOUBLE PRECISION NULL,
  report_json JSONB NOT NULL,
  assessed_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS frost_reports_user_id_idx ON frost_reports (user_id, assessed_at DESC);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  severity TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  related_id TEXT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  delivery_channel TEXT NOT NULL DEFAULT 'in_app',
  created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS alerts_user_id_idx ON alerts (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  context_summary TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS chat_messages_user_id_idx ON chat_messages (user_id, created_at ASC);

CREATE TABLE IF NOT EXISTS action_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  source_id TEXT NULL,
  title TEXT NOT NULL,
  why_it_matters TEXT NOT NULL,
  steps_json JSONB NOT NULL,
  timing TEXT NOT NULL,
  severity TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS action_items_user_id_idx ON action_items (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS app_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
