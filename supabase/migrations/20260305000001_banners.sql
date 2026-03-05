-- ─── Tabela banners ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS banners (
  id              serial PRIMARY KEY,
  name            varchar(100) NOT NULL,
  position        varchar(50) NOT NULL,
  image_desktop   text NOT NULL,
  image_mobile    text NOT NULL,
  link_url        text,
  link_target     varchar(10) DEFAULT '_blank',
  is_active       boolean DEFAULT true,
  starts_at       timestamptz,
  ends_at         timestamptz,
  created_at      timestamptz DEFAULT now()
);

-- RLS
ALTER TABLE banners ENABLE ROW LEVEL SECURITY;

-- Svi mogu čitati aktivne banere
CREATE POLICY "banners_select_all" ON banners
  FOR SELECT USING (true);

-- Samo service_role (admin klijent) može insert/update/delete
CREATE POLICY "banners_insert_service" ON banners
  FOR INSERT WITH CHECK (false);

CREATE POLICY "banners_update_service" ON banners
  FOR UPDATE USING (false);

CREATE POLICY "banners_delete_service" ON banners
  FOR DELETE USING (false);

-- ─── Storage bucket za banere ────────────────────────────────────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'banners',
  'banners',
  true,
  2097152,  -- 2MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Public read pristup za banners bucket
CREATE POLICY "banners_storage_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'banners');

-- Service role upload (admin)
CREATE POLICY "banners_storage_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'banners');

CREATE POLICY "banners_storage_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'banners');
