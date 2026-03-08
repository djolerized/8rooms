-- ============================================
-- KVADOVI (ATVs) — kategorija, marke, quad_type kolona
-- ============================================

-- 1) Kolona quad_type na listings tabeli
ALTER TABLE listings ADD COLUMN IF NOT EXISTS quad_type varchar(30);

CREATE INDEX IF NOT EXISTS idx_listings_quad_type
  ON listings(quad_type) WHERE quad_type IS NOT NULL;

-- 2) Kategorija
INSERT INTO categories (id, name, slug, icon, sort_order)
VALUES (9, 'Kvadovi', 'kvadovi', 'square', 9)
ON CONFLICT (id) DO NOTHING;

-- 3) Marke za kvadove (category_id = 9)
INSERT INTO brands (name, slug, category_id, sort_order) VALUES
('Yamaha',        'yamaha',        9, 1),
('Honda',         'honda',         9, 2),
('Can-Am',        'can-am',        9, 3),
('Polaris',       'polaris',       9, 4),
('Kawasaki',      'kawasaki',      9, 5),
('Suzuki',        'suzuki',        9, 6),
('CF Moto',       'cf-moto',       9, 7),
('Kymco',         'kymco',         9, 100),
('Linhai',        'linhai',        9, 101),
('TGB',           'tgb',           9, 102),
('Arctic Cat',    'arctic-cat',    9, 103),
('BRP',           'brp',           9, 104),
('Cectek',        'cectek',        9, 105),
('Access Motor',  'access-motor',  9, 106),
('Segway',        'segway',        9, 107),
('Ostalo',        'ostalo',        9, 9999)
ON CONFLICT (category_id, slug) DO NOTHING;
