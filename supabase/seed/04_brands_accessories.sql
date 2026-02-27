-- =============================================================
-- Seed 04: Marke opreme po kategorijama
--   cat 3 → Kacige
--   cat 4 → Odeća
--   cat 5 → Obuća
--   cat 6 → Gume
--
-- Napomena: kategorije 7 (Delovi) i 8 (Oprema) nemaju marke.
-- =============================================================

INSERT INTO brands (category_id, name, slug, sort_order, is_active) VALUES

  -- ── Kacige (cat 3) ───────────────────────────────────────────
  (3, 'Arai',            'arai',            1,  true),
  (3, 'Shoei',           'shoei',           2,  true),
  (3, 'AGV',             'agv',             3,  true),
  (3, 'HJC',             'hjc',             4,  true),
  (3, 'Nolan',           'nolan',           5,  true),
  (3, 'Bell',            'bell',            6,  true),
  (3, 'Schuberth',       'schuberth',       7,  true),
  (3, 'Shark',           'shark',           8,  true),
  (3, 'LS2',             'ls2',             9,  true),
  (3, 'MT Helmets',      'mt-helmets',      10, true),
  (3, 'X-Lite',          'x-lite',          11, true),
  (3, 'Caberg',          'caberg',          12, true),
  (3, 'Airoh',           'airoh',           13, true),
  (3, 'Ruroc',           'ruroc',           14, true),
  (3, 'Klim',            'klim',            15, true),
  (3, 'Nexx',            'nexx',            16, true),
  (3, 'Astone',          'astone',          17, true),
  (3, 'Lazer',           'lazer',           18, true),
  (3, 'Suomy',           'suomy',           19, true),
  (3, 'Icon',            'icon',            20, true),

  -- ── Odeća (cat 4) ────────────────────────────────────────────
  (4, 'Alpinestars',     'alpinestars',     1,  true),
  (4, 'Dainese',         'dainese',         2,  true),
  (4, 'Rev''It',         'revit',           3,  true),
  (4, 'Held',            'held',            4,  true),
  (4, 'Rukka',           'rukka',           5,  true),
  (4, 'Klim',            'klim',            6,  true),
  (4, 'Spidi',           'spidi',           7,  true),
  (4, 'Knox',            'knox',            8,  true),
  (4, 'Oxford',          'oxford',          9,  true),
  (4, 'Ixon',            'ixon',            10, true),
  (4, 'Furygan',         'furygan',         11, true),
  (4, 'Bering',          'bering',          12, true),
  (4, 'Segura',          'segura',          13, true),
  (4, 'Büse',            'buse',            14, true),
  (4, 'Macna',           'macna',           15, true),
  (4, 'Richa',           'richa',           16, true),
  (4, 'Helstons',        'helstons',        17, true),
  (4, 'Stadler',         'stadler',         18, true),

  -- ── Obuća (cat 5) ────────────────────────────────────────────
  (5, 'Sidi',            'sidi',            1,  true),
  (5, 'TCX',             'tcx',             2,  true),
  (5, 'Alpinestars',     'alpinestars',     3,  true),
  (5, 'Dainese',         'dainese',         4,  true),
  (5, 'Gaerne',          'gaerne',          5,  true),
  (5, 'Forma',           'forma',           6,  true),
  (5, 'Daytona',         'daytona',         7,  true),
  (5, 'Falco',           'falco',           8,  true),
  (5, 'Rev''It',         'revit',           9,  true),
  (5, 'Spidi',           'spidi',           10, true),
  (5, 'Held',            'held',            11, true),
  (5, 'Büse',            'buse',            12, true),
  (5, 'Oxtar',           'oxtar',           13, true),
  (5, 'XPD',             'xpd',             14, true),

  -- ── Gume (cat 6) ─────────────────────────────────────────────
  (6, 'Mitas',           'mitas',           1,  true),
  (6, 'Michelin',        'michelin',        2,  true),
  (6, 'Pirelli',         'pirelli',         3,  true),
  (6, 'Bridgestone',     'bridgestone',     4,  true),
  (6, 'Dunlop',          'dunlop',          5,  true),
  (6, 'Continental',     'continental',     6,  true),
  (6, 'Metzeler',        'metzeler',        7,  true),
  (6, 'Maxxis',          'maxxis',          8,  true),
  (6, 'Shinko',          'shinko',          9,  true),
  (6, 'Heidenau',        'heidenau',        10, true),
  (6, 'Avon',            'avon',            11, true),
  (6, 'Kenda',           'kenda',           12, true),
  (6, 'IRC',             'irc',             13, true),
  (6, 'Vee Rubber',      'vee-rubber',      14, true),
  (6, 'Mefo',            'mefo',            15, true)

ON CONFLICT (category_id, slug) DO NOTHING;
