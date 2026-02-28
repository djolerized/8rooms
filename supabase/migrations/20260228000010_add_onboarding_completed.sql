-- =============================================================
-- Migracija 10: Dodaje onboarding_completed u profiles tabelu
-- =============================================================

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean DEFAULT false;
