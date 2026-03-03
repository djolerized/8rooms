-- =============================================================
-- Migracija: directory_listings tabela + RLS + Storage bucket
-- =============================================================

CREATE TABLE IF NOT EXISTS directory_listings (
  id            serial PRIMARY KEY,
  name          varchar(200) NOT NULL,
  type          varchar(50) NOT NULL,
  address       varchar(200),
  city_id       integer REFERENCES cities(id),
  lat           numeric(10,7),
  lng           numeric(10,7),
  phone         varchar(20),
  website       varchar(200),
  description   text,
  logo_url      text,
  is_promoted   boolean DEFAULT false,
  is_active     boolean DEFAULT true,
  created_at    timestamptz DEFAULT now(),
  updated_at    timestamptz DEFAULT now()
);

-- Vrednosti za type:
-- servis      → Servis motocikala
-- prodavnica  → Prodavnica i salon
-- skola       → Škola vožnje
-- rental      → Iznajmljivanje motocikala
-- oprema      → Prodavnica opreme i delova
-- ostalo      → Ostalo

-- -------------------------------------------------------------
-- RLS
-- -------------------------------------------------------------

ALTER TABLE directory_listings ENABLE ROW LEVEL SECURITY;

-- Svi mogu čitati aktivne unose (frontend mapa)
CREATE POLICY "directory_listings_public_read"
  ON directory_listings FOR SELECT
  USING (is_active = true);

-- Admin može sve
CREATE POLICY "directory_listings_admin_all"
  ON directory_listings FOR ALL
  USING (is_admin());

-- -------------------------------------------------------------
-- Storage bucket za logo-e
-- -------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES ('directory-logos', 'directory-logos', true)
ON CONFLICT DO NOTHING;

CREATE POLICY "directory_logos_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'directory-logos');

CREATE POLICY "directory_logos_admin_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'directory-logos' AND is_admin());

CREATE POLICY "directory_logos_admin_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'directory-logos' AND is_admin());
