-- =============================================================
-- Migracija 9: Pomoćne PostgreSQL funkcije
-- =============================================================

-- -------------------------------------------------------------
-- increment_listing_views — atomički inkrement views_count
-- Poziva se kao server action bez race condition-a
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION increment_listing_views(p_listing_id integer)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  UPDATE listings
  SET views_count = views_count + 1
  WHERE id = p_listing_id;
$$;
