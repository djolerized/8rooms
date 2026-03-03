-- RPC: vraća samo marke koje imaju bar jedan aktivan oglas u datoj kategoriji
CREATE OR REPLACE FUNCTION get_active_brands(p_category_id int)
RETURNS TABLE(id int, name text, slug text)
LANGUAGE sql STABLE
AS $$
  SELECT DISTINCT b.id, b.name::text, b.slug::text
  FROM brands b
  INNER JOIN listings l ON l.brand_id = b.id
  WHERE l.category_id = p_category_id
    AND l.status = 'active'
    AND b.is_active = true
  ORDER BY b.name ASC;
$$;
