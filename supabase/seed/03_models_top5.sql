-- =============================================================
-- Seed 03: Modeli motocikala — top 5 proizvođača
--          Honda · Yamaha · Kawasaki · BMW · Ducati
--
-- Koristi subquery za brand_id da ne zavisi od konkretnih ID-eva.
-- =============================================================

-- ── HONDA ─────────────────────────────────────────────────────
INSERT INTO models (brand_id, name, slug, is_active)
SELECT
  (SELECT id FROM brands WHERE slug = 'honda' AND category_id = 1),
  v.name, v.slug, true
FROM (VALUES
  ('CB125R',                       'cb125r'),
  ('CB300R',                       'cb300r'),
  ('CB500F',                       'cb500f'),
  ('CB500X',                       'cb500x'),
  ('CB650R',                       'cb650r'),
  ('CB1000R',                      'cb1000r'),
  ('CBR500R',                      'cbr500r'),
  ('CBR650R',                      'cbr650r'),
  ('CBR600RR',                     'cbr600rr'),
  ('CBR1000RR Fireblade',          'cbr1000rr-fireblade'),
  ('CBR1000RR-R Fireblade SP',     'cbr1000rr-r-fireblade-sp'),
  ('Africa Twin CRF1100L',         'africa-twin-crf1100l'),
  ('Africa Twin CRF1100L Adv.',    'africa-twin-crf1100l-adv'),
  ('NC750X',                       'nc750x'),
  ('NC750S',                       'nc750s'),
  ('Forza 125',                    'forza-125'),
  ('Forza 350',                    'forza-350'),
  ('Forza 750',                    'forza-750'),
  ('PCX 125',                      'pcx-125'),
  ('ADV 350',                      'adv-350'),
  ('CMX500 Rebel',                 'cmx500-rebel'),
  ('CMX1100 Rebel',                'cmx1100-rebel'),
  ('CRF300L',                      'crf300l'),
  ('CRF300 Rally',                 'crf300-rally'),
  ('CRF450L',                      'crf450l'),
  ('CRF450RX',                     'crf450rx'),
  ('Monkey 125',                   'monkey-125'),
  ('Super Cub 125',                'super-cub-125'),
  ('Gold Wing GL1800',             'gold-wing-gl1800'),
  ('Gold Wing Tour',               'gold-wing-tour')
) AS v(name, slug)
ON CONFLICT (brand_id, slug) DO NOTHING;

-- ── YAMAHA ────────────────────────────────────────────────────
INSERT INTO models (brand_id, name, slug, is_active)
SELECT
  (SELECT id FROM brands WHERE slug = 'yamaha' AND category_id = 1),
  v.name, v.slug, true
FROM (VALUES
  ('MT-03',                        'mt-03'),
  ('MT-07',                        'mt-07'),
  ('MT-09',                        'mt-09'),
  ('MT-09 SP',                     'mt-09-sp'),
  ('MT-10',                        'mt-10'),
  ('MT-10 SP',                     'mt-10-sp'),
  ('R3',                           'r3'),
  ('R7',                           'r7'),
  ('R1',                           'r1'),
  ('R1M',                          'r1m'),
  ('Tracer 7',                     'tracer-7'),
  ('Tracer 7 GT',                  'tracer-7-gt'),
  ('Tracer 9',                     'tracer-9'),
  ('Tracer 9 GT',                  'tracer-9-gt'),
  ('Ténéré 700',                   'tenere-700'),
  ('Ténéré 700 World Raid',        'tenere-700-world-raid'),
  ('Super Ténéré 1200',            'super-tenere-1200'),
  ('TMAX 560',                     'tmax-560'),
  ('XMAX 300',                     'xmax-300'),
  ('XMAX 125',                     'xmax-125'),
  ('NMAX 125',                     'nmax-125'),
  ('XSR700',                       'xsr700'),
  ('XSR900',                       'xsr900'),
  ('Niken',                        'niken'),
  ('WR450F',                       'wr450f'),
  ('WR250F',                       'wr250f'),
  ('YZ450F',                       'yz450f'),
  ('YZ250F',                       'yz250f'),
  ('Ténéré 250',                   'tenere-250')
) AS v(name, slug)
ON CONFLICT (brand_id, slug) DO NOTHING;

-- ── KAWASAKI ──────────────────────────────────────────────────
INSERT INTO models (brand_id, name, slug, is_active)
SELECT
  (SELECT id FROM brands WHERE slug = 'kawasaki' AND category_id = 1),
  v.name, v.slug, true
FROM (VALUES
  ('Z400',                         'z400'),
  ('Z650',                         'z650'),
  ('Z650 RS',                      'z650-rs'),
  ('Z900',                         'z900'),
  ('Z900 RS',                      'z900-rs'),
  ('Z900 RS SE',                   'z900-rs-se'),
  ('Z1000',                        'z1000'),
  ('Z1000 SX',                     'z1000-sx'),
  ('Ninja 400',                    'ninja-400'),
  ('Ninja 650',                    'ninja-650'),
  ('Ninja 1000 SX',                'ninja-1000-sx'),
  ('ZX-4RR',                       'zx-4rr'),
  ('ZX-6R',                        'zx-6r'),
  ('ZX-636',                       'zx-636'),
  ('ZX-10R',                       'zx-10r'),
  ('ZX-10RR',                      'zx-10rr'),
  ('ZX-25R',                       'zx-25r'),
  ('Ninja H2',                     'ninja-h2'),
  ('Ninja H2R',                    'ninja-h2r'),
  ('Versys 650',                   'versys-650'),
  ('Versys 1000',                  'versys-1000'),
  ('Versys 1000 SE',               'versys-1000-se'),
  ('KLX300',                       'klx300'),
  ('KLX300R',                      'klx300r'),
  ('KX450',                        'kx450'),
  ('KX250',                        'kx250'),
  ('Vulcan S',                     'vulcan-s'),
  ('Vulcan 1700 Vaquero',          'vulcan-1700-vaquero')
) AS v(name, slug)
ON CONFLICT (brand_id, slug) DO NOTHING;

-- ── BMW ───────────────────────────────────────────────────────
INSERT INTO models (brand_id, name, slug, is_active)
SELECT
  (SELECT id FROM brands WHERE slug = 'bmw' AND category_id = 1),
  v.name, v.slug, true
FROM (VALUES
  ('R1250GS',                      'r1250gs'),
  ('R1250GS Adventure',            'r1250gs-adventure'),
  ('F750GS',                       'f750gs'),
  ('F850GS',                       'f850gs'),
  ('F850GS Adventure',             'f850gs-adventure'),
  ('G310GS',                       'g310gs'),
  ('G310R',                        'g310r'),
  ('S1000RR',                      's1000rr'),
  ('M1000RR',                      'm1000rr'),
  ('M1000R',                       'm1000r'),
  ('M1000XR',                      'm1000xr'),
  ('S1000R',                       's1000r'),
  ('S1000XR',                      's1000xr'),
  ('R1250R',                       'r1250r'),
  ('R1250RS',                      'r1250rs'),
  ('R1250RT',                      'r1250rt'),
  ('K1600GT',                      'k1600gt'),
  ('K1600GTL',                     'k1600gtl'),
  ('K1600 Grand America',          'k1600-grand-america'),
  ('R nineT',                      'r-ninet'),
  ('R nineT Scrambler',            'r-ninet-scrambler'),
  ('R nineT Pure',                 'r-ninet-pure'),
  ('R nineT Urban G/S',            'r-ninet-urban-gs'),
  ('F900R',                        'f900r'),
  ('F900XR',                       'f900xr'),
  ('CE 04',                        'ce-04'),
  ('CE 02',                        'ce-02')
) AS v(name, slug)
ON CONFLICT (brand_id, slug) DO NOTHING;

-- ── DUCATI ────────────────────────────────────────────────────
INSERT INTO models (brand_id, name, slug, is_active)
SELECT
  (SELECT id FROM brands WHERE slug = 'ducati' AND category_id = 1),
  v.name, v.slug, true
FROM (VALUES
  ('Monster 937',                  'monster-937'),
  ('Monster SP',                   'monster-sp'),
  ('Monster 1200',                 'monster-1200'),
  ('Monster 1200 S',               'monster-1200-s'),
  ('Multistrada V4',               'multistrada-v4'),
  ('Multistrada V4 S',             'multistrada-v4-s'),
  ('Multistrada V4 Rally',         'multistrada-v4-rally'),
  ('Multistrada V4 Pikes Peak',    'multistrada-v4-pikes-peak'),
  ('DesertX',                      'desertx'),
  ('DesertX Rally',                'desertx-rally'),
  ('Panigale V2',                  'panigale-v2'),
  ('Panigale V2 S',                'panigale-v2-s'),
  ('Panigale V4',                  'panigale-v4'),
  ('Panigale V4 S',                'panigale-v4-s'),
  ('Panigale V4 R',                'panigale-v4-r'),
  ('Panigale V4 SP2',              'panigale-v4-sp2'),
  ('Streetfighter V4',             'streetfighter-v4'),
  ('Streetfighter V4 S',           'streetfighter-v4-s'),
  ('Streetfighter V2',             'streetfighter-v2'),
  ('Scrambler Icon',               'scrambler-icon'),
  ('Scrambler Desert Sled',        'scrambler-desert-sled'),
  ('Scrambler Nightshift',         'scrambler-nightshift'),
  ('Scrambler Full Throttle',      'scrambler-full-throttle'),
  ('Scrambler Urban Motard',       'scrambler-urban-motard'),
  ('Diavel V4',                    'diavel-v4'),
  ('XDiavel',                      'xdiavel'),
  ('XDiavel S',                    'xdiavel-s'),
  ('Hypermotard 950',              'hypermotard-950'),
  ('Hypermotard 950 SP',           'hypermotard-950-sp'),
  ('SuperSport 950',               'supersport-950'),
  ('SuperSport 950 S',             'supersport-950-s')
) AS v(name, slug)
ON CONFLICT (brand_id, slug) DO NOTHING;
