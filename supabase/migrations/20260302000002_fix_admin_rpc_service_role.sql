-- Popravka: admin RPC funkcije moraju dozvoljavati pozive od service role klijenta.
-- Service role ne postavlja auth.uid() (vraća NULL), pa je prethodna provera uvek pucala.
-- Nova logika: dozvoli ako je auth.uid() NULL (= service role, poverljiv server-side poziv)
--              ILI ako je auth.uid() postavljen i korisnik je admin.

CREATE OR REPLACE FUNCTION admin_list_users(
  p_search  text DEFAULT '',
  p_limit   int  DEFAULT 50,
  p_offset  int  DEFAULT 0
)
RETURNS TABLE (
  id                    uuid,
  email                 text,
  display_name          text,
  avatar_url            text,
  is_company            boolean,
  is_admin              boolean,
  is_banned             boolean,
  custom_listing_limit  integer,
  city_id               integer,
  city_name             text,
  phone                 text,
  address               text,
  created_at            timestamptz,
  listing_count         bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Dozvoli: service role (auth.uid() IS NULL) ili autentifikovani admin
  IF auth.uid() IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true
  ) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    u.email::text,
    p.display_name,
    p.avatar_url,
    p.is_company,
    p.is_admin,
    p.is_banned,
    p.custom_listing_limit,
    p.city_id,
    c.name::text AS city_name,
    p.phone,
    p.address,
    p.created_at,
    COUNT(l.id)::bigint AS listing_count
  FROM profiles p
  JOIN auth.users u ON p.id = u.id
  LEFT JOIN cities c ON p.city_id = c.id
  LEFT JOIN listings l ON l.user_id = p.id
  WHERE (
    p_search = ''
    OR p.display_name ILIKE '%' || p_search || '%'
    OR u.email       ILIKE '%' || p_search || '%'
  )
  GROUP BY
    p.id, u.email, p.display_name, p.avatar_url,
    p.is_company, p.is_admin, p.is_banned,
    p.custom_listing_limit, p.city_id, c.name,
    p.phone, p.address, p.created_at
  ORDER BY p.created_at DESC
  LIMIT  p_limit
  OFFSET p_offset;
END;
$$;

CREATE OR REPLACE FUNCTION admin_count_users(p_search text DEFAULT '')
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count bigint;
BEGIN
  -- Dozvoli: service role (auth.uid() IS NULL) ili autentifikovani admin
  IF auth.uid() IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true
  ) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT COUNT(*)::bigint INTO v_count
  FROM profiles p
  JOIN auth.users u ON p.id = u.id
  WHERE (
    p_search = ''
    OR p.display_name ILIKE '%' || p_search || '%'
    OR u.email       ILIKE '%' || p_search || '%'
  );

  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION admin_list_users(text, int, int) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_count_users(text)          TO authenticated;
