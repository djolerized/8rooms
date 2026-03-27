-- ============================================
-- SKUTERI (Scooters) — kategorija, marke, sort_order ažuriranje
-- ============================================

-- 1) Kategorija
INSERT INTO categories (id, name, slug, icon, sort_order)
VALUES (10, 'Skuteri', 'skuteri', 'skuteri', 2)
ON CONFLICT (id) DO NOTHING;

-- 2) Marke za skutere (category_id = 10)
INSERT INTO brands (name, slug, category_id, sort_order) VALUES
('Piaggio',   'piaggio',   10, 1),
('Vespa',     'vespa',     10, 2),
('Honda',     'honda',     10, 3),
('Yamaha',    'yamaha',    10, 4),
('Suzuki',    'suzuki',    10, 5),
('Kymco',     'kymco',     10, 6),
('SYM',       'sym',       10, 7),
('Aprilia',   'aprilia',   10, 8),
('Peugeot',   'peugeot',   10, 9),
('Gilera',    'gilera',    10, 10),
('Benelli',   'benelli',   10, 11),
('BMW',       'bmw',       10, 12),
('Burgman',   'burgman',   10, 13),
('Malaguti',  'malaguti',  10, 14),
('Italjet',   'italjet',   10, 15),
('Ostalo',    'ostalo',    10, 9999)
ON CONFLICT (category_id, slug) DO NOTHING;

-- 3) Ažuriraj sort_order za sve kategorije
UPDATE categories SET sort_order = 1  WHERE slug = 'motocikli';
UPDATE categories SET sort_order = 2  WHERE slug = 'skuteri';
UPDATE categories SET sort_order = 3  WHERE slug = 'kvadovi';
UPDATE categories SET sort_order = 4  WHERE slug = 'elektricna-vozila';
UPDATE categories SET sort_order = 5  WHERE slug = 'kacige';
UPDATE categories SET sort_order = 6  WHERE slug = 'odeca';
UPDATE categories SET sort_order = 7  WHERE slug = 'obuca';
UPDATE categories SET sort_order = 8  WHERE slug = 'gume';
UPDATE categories SET sort_order = 9  WHERE slug = 'delovi';
UPDATE categories SET sort_order = 10 WHERE slug = 'oprema';
