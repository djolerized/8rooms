-- Dodaj kolone za verifikaciju firmenih profila
ALTER TABLE company_profiles
  ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz;
