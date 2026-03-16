-- ─── Claim kolone na directory_listings ──────────────────────────────────────

ALTER TABLE directory_listings
ADD COLUMN IF NOT EXISTS claimed_by uuid REFERENCES profiles(id),
ADD COLUMN IF NOT EXISTS claimed_at timestamptz,
ADD COLUMN IF NOT EXISTS is_claimed boolean DEFAULT false;

-- ─── Tabela za zahteve za preuzimanje profila ───────────────────────────────

CREATE TABLE IF NOT EXISTS directory_claim_requests (
  id                   serial       PRIMARY KEY,
  directory_listing_id integer      NOT NULL REFERENCES directory_listings(id) ON DELETE CASCADE,
  user_id              uuid         NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status               varchar(20)  NOT NULL DEFAULT 'pending',
  message              text,
  admin_note           text,
  created_at           timestamptz  NOT NULL DEFAULT now(),
  updated_at           timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_directory_claim_requests_listing
  ON directory_claim_requests(directory_listing_id);
CREATE INDEX IF NOT EXISTS idx_directory_claim_requests_user
  ON directory_claim_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_directory_claim_requests_status
  ON directory_claim_requests(status);

-- ─── RLS ─────────────────────────────────────────────────────────────────────

ALTER TABLE directory_claim_requests ENABLE ROW LEVEL SECURITY;

-- SELECT: vlasnik zahteva ili admin
CREATE POLICY "claim_requests_select" ON directory_claim_requests
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true
    )
  );

-- INSERT: ulogovani korisnik
CREATE POLICY "claim_requests_insert" ON directory_claim_requests
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
  );

-- UPDATE: samo admin
CREATE POLICY "claim_requests_update" ON directory_claim_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true
    )
  );
