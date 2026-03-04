-- Add cover_image_url to company_profiles
ALTER TABLE company_profiles
  ADD COLUMN IF NOT EXISTS cover_image_url text;

-- Create 'covers' storage bucket for company cover images
INSERT INTO storage.buckets (id, name, public)
VALUES ('covers', 'covers', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policy: authenticated users can upload their own cover
CREATE POLICY "Users can upload own cover"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'covers' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Storage policy: authenticated users can update their own cover
CREATE POLICY "Users can update own cover"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'covers' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Storage policy: public read access for covers
CREATE POLICY "Public read covers"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'covers');
