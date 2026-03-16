-- ─── Nove kolone na directory_listings ────────────────────────────────────────

ALTER TABLE directory_listings
ADD COLUMN IF NOT EXISTS phone2 varchar(20),
ADD COLUMN IF NOT EXISTS working_hours varchar(200);

-- ─── Storage: dozvoli claimed korisnicima upload loga ────────────────────────

CREATE POLICY "directory_logos_owner_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'directory-logos'
    AND auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM directory_listings WHERE claimed_by = auth.uid()
    )
  );

-- ─── Tabela za poslovnice ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS directory_locations (
  id                   serial       PRIMARY KEY,
  directory_listing_id integer      NOT NULL REFERENCES directory_listings(id) ON DELETE CASCADE,
  name                 varchar(200),
  address              varchar(200),
  city_id              integer      REFERENCES cities(id),
  phone                varchar(50),
  working_hours        varchar(200),
  lat                  numeric(10, 6),
  lng                  numeric(10, 6),
  is_active            boolean      NOT NULL DEFAULT true,
  created_at           timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_directory_locations_listing
  ON directory_locations(directory_listing_id);

-- ─── RLS ─────────────────────────────────────────────────────────────────────

ALTER TABLE directory_locations ENABLE ROW LEVEL SECURITY;

-- SELECT: svi
CREATE POLICY "directory_locations_select" ON directory_locations
  FOR SELECT USING (true);

-- INSERT: claimed_by korisnik ili admin
CREATE POLICY "directory_locations_insert" ON directory_locations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM directory_listings
      WHERE id = directory_listing_id AND claimed_by = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true
    )
  );

-- UPDATE: claimed_by korisnik ili admin
CREATE POLICY "directory_locations_update" ON directory_locations
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM directory_listings
      WHERE id = directory_locations.directory_listing_id AND claimed_by = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true
    )
  );

-- DELETE: claimed_by korisnik ili admin
CREATE POLICY "directory_locations_delete" ON directory_locations
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM directory_listings
      WHERE id = directory_locations.directory_listing_id AND claimed_by = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true
    )
  );

-- ─── RLS za directory_listings UPDATE od claimed korisnika ───────────────────

-- Dozvoli claimed korisniku da ažurira svoj profil
CREATE POLICY "directory_listings_update_owner" ON directory_listings
  FOR UPDATE USING (
    claimed_by = auth.uid()
  );
