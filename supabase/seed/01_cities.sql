-- =============================================================
-- Seed 01: Gradovi Srbije
-- 10 popularnih gradova označeni sa is_popular = true:
--   Beograd, Novi Sad, Niš, Kragujevac, Subotica,
--   Čačak, Zrenjanin, Pančevo, Kraljevo, Novi Pazar
-- =============================================================

INSERT INTO cities (name, region, slug, is_popular, is_active) VALUES

  -- ── Popularni gradovi ────────────────────────────────────────
  ('Beograd',              'Beograd',                    'beograd',              true,  true),
  ('Novi Sad',             'Vojvodina',                  'novi-sad',             true,  true),
  ('Niš',                  'Južna i Istočna Srbija',     'nis',                  true,  true),
  ('Kragujevac',           'Šumadija i Zapadna Srbija',  'kragujevac',           true,  true),
  ('Subotica',             'Vojvodina',                  'subotica',             true,  true),
  ('Čačak',                'Šumadija i Zapadna Srbija',  'cacak',                true,  true),
  ('Zrenjanin',            'Vojvodina',                  'zrenjanin',            true,  true),
  ('Pančevo',              'Beograd',                    'pancevo',              true,  true),
  ('Kraljevo',             'Šumadija i Zapadna Srbija',  'kraljevo',             true,  true),
  ('Novi Pazar',           'Raška',                      'novi-pazar',           true,  true),

  -- ── Beograd i okolina ────────────────────────────────────────
  ('Zemun',                'Beograd',                    'zemun',                false, true),
  ('Surčin',               'Beograd',                    'surcin',               false, true),
  ('Obrenovac',            'Beograd',                    'obrenovac',            false, true),
  ('Lazarevac',            'Beograd',                    'lazarevac',            false, true),
  ('Mladenovac',           'Beograd',                    'mladenovac',           false, true),
  ('Smederevo',            'Šumadija i Zapadna Srbija',  'smederevo',            false, true),
  ('Smederevska Palanka',  'Šumadija i Zapadna Srbija',  'smederevska-palanka',  false, true),
  ('Velika Plana',         'Šumadija i Zapadna Srbija',  'velika-plana',         false, true),
  ('Požarevac',            'Šumadija i Zapadna Srbija',  'pozarevac',            false, true),

  -- ── Vojvodina ────────────────────────────────────────────────
  ('Sombor',               'Vojvodina',                  'sombor',               false, true),
  ('Kikinda',              'Vojvodina',                  'kikinda',              false, true),
  ('Vršac',                'Vojvodina',                  'vrsac',                false, true),
  ('Sremska Mitrovica',    'Vojvodina',                  'sremska-mitrovica',    false, true),
  ('Ruma',                 'Vojvodina',                  'ruma',                 false, true),
  ('Inđija',               'Vojvodina',                  'indjija',              false, true),
  ('Stara Pazova',         'Vojvodina',                  'stara-pazova',         false, true),
  ('Bačka Palanka',        'Vojvodina',                  'backa-palanka',        false, true),
  ('Bečej',                'Vojvodina',                  'becej',                false, true),
  ('Vrbas',                'Vojvodina',                  'vrbas',                false, true),
  ('Srbobran',             'Vojvodina',                  'srbobran',             false, true),
  ('Bačka Topola',         'Vojvodina',                  'backa-topola',         false, true),
  ('Kanjiža',              'Vojvodina',                  'kanjiza',              false, true),
  ('Senta',                'Vojvodina',                  'senta',                false, true),
  ('Ada',                  'Vojvodina',                  'ada',                  false, true),
  ('Apatin',               'Vojvodina',                  'apatin',               false, true),
  ('Odžaci',               'Vojvodina',                  'odzaci',               false, true),
  ('Temerin',              'Vojvodina',                  'temerin',              false, true),
  ('Žabalj',               'Vojvodina',                  'zabalj',               false, true),
  ('Kovin',                'Vojvodina',                  'kovin',                false, true),
  ('Alibunar',             'Vojvodina',                  'alibunar',             false, true),
  ('Bela Crkva',           'Vojvodina',                  'bela-crkva',           false, true),
  ('Novi Bečej',           'Vojvodina',                  'novi-becej',           false, true),
  ('Čoka',                 'Vojvodina',                  'coka',                 false, true),
  ('Kula',                 'Vojvodina',                  'kula',                 false, true),

  -- ── Šumadija i Zapadna Srbija ────────────────────────────────
  ('Aranđelovac',          'Šumadija i Zapadna Srbija',  'arandjelovac',         false, true),
  ('Topola',               'Šumadija i Zapadna Srbija',  'topola',               false, true),
  ('Jagodina',             'Šumadija i Zapadna Srbija',  'jagodina',             false, true),
  ('Paraćin',              'Šumadija i Zapadna Srbija',  'paracin',              false, true),
  ('Ćuprija',              'Šumadija i Zapadna Srbija',  'cuprija',              false, true),
  ('Valjevo',              'Šumadija i Zapadna Srbija',  'valjevo',              false, true),
  ('Šabac',                'Šumadija i Zapadna Srbija',  'sabac',                false, true),
  ('Loznica',              'Šumadija i Zapadna Srbija',  'loznica',              false, true),
  ('Užice',                'Šumadija i Zapadna Srbija',  'uzice',                false, true),
  ('Gornji Milanovac',     'Šumadija i Zapadna Srbija',  'gornji-milanovac',     false, true),
  ('Ivanjica',             'Šumadija i Zapadna Srbija',  'ivanjica',             false, true),
  ('Požega',               'Šumadija i Zapadna Srbija',  'pozega',               false, true),
  ('Priboj',               'Šumadija i Zapadna Srbija',  'priboj',               false, true),
  ('Nova Varoš',           'Šumadija i Zapadna Srbija',  'nova-varos',           false, true),
  ('Vrnjačka Banja',       'Šumadija i Zapadna Srbija',  'vrnjacka-banja',       false, true),

  -- ── Južna i Istočna Srbija ───────────────────────────────────
  ('Leskovac',             'Južna i Istočna Srbija',     'leskovac',             false, true),
  ('Vranje',               'Južna i Istočna Srbija',     'vranje',               false, true),
  ('Zaječar',              'Južna i Istočna Srbija',     'zajecar',              false, true),
  ('Pirot',                'Južna i Istočna Srbija',     'pirot',                false, true),
  ('Bor',                  'Južna i Istočna Srbija',     'bor',                  false, true),
  ('Prokuplje',            'Južna i Istočna Srbija',     'prokuplje',            false, true),
  ('Kuršumlija',           'Južna i Istočna Srbija',     'kursumlija',           false, true),
  ('Aleksinac',            'Južna i Istočna Srbija',     'aleksinac',            false, true),
  ('Negotin',              'Južna i Istočna Srbija',     'negotin',              false, true),
  ('Knjaževac',            'Južna i Istočna Srbija',     'knjazevac',            false, true),
  ('Vlasotince',           'Južna i Istočna Srbija',     'vlasotince',           false, true),
  ('Surdulica',            'Južna i Istočna Srbija',     'surdulica',            false, true),
  ('Majdanpek',            'Južna i Istočna Srbija',     'majdanpek',            false, true),
  ('Kladovo',              'Južna i Istočna Srbija',     'kladovo',              false, true),

  -- ── Raška ────────────────────────────────────────────────────
  ('Tutin',                'Raška',                      'tutin',                false, true)

ON CONFLICT (slug) DO NOTHING;
