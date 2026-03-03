-- ============================================================
-- Migracija: dodaje slug kolonu u directory_listings
-- ============================================================

ALTER TABLE directory_listings
  ADD COLUMN IF NOT EXISTS slug varchar(250) UNIQUE;

-- Index za brzo pretraživanje po slug-u
CREATE INDEX IF NOT EXISTS idx_directory_listings_slug
  ON directory_listings(slug);
