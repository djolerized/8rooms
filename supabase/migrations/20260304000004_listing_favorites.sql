-- Listing favorites table
CREATE TABLE listing_favorites (
  id          serial PRIMARY KEY,
  user_id     uuid REFERENCES profiles(id) ON DELETE CASCADE,
  listing_id  integer REFERENCES listings(id) ON DELETE CASCADE,
  created_at  timestamptz DEFAULT now(),
  UNIQUE (user_id, listing_id)
);

CREATE INDEX idx_favorites_user ON listing_favorites(user_id);
CREATE INDEX idx_favorites_listing ON listing_favorites(listing_id);

-- RLS
ALTER TABLE listing_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own favorites"
  ON listing_favorites FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own favorites"
  ON listing_favorites FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own favorites"
  ON listing_favorites FOR DELETE
  USING (user_id = auth.uid());
