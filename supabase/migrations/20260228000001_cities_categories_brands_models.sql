-- =============================================================
-- Migracija 1: Šifarnici — cities, categories, brands, models
-- =============================================================

-- -------------------------------------------------------------
-- CITIES
-- -------------------------------------------------------------
CREATE TABLE cities (
  id         serial PRIMARY KEY,
  name       varchar(100) NOT NULL,
  region     varchar(100),
  slug       varchar(100) UNIQUE NOT NULL,
  is_popular boolean DEFAULT false,
  is_active  boolean DEFAULT true
);

-- -------------------------------------------------------------
-- CATEGORIES
-- -------------------------------------------------------------
CREATE TABLE categories (
  id         serial PRIMARY KEY,
  name       varchar(100) NOT NULL,
  slug       varchar(100) UNIQUE NOT NULL,
  icon       varchar(50),
  sort_order integer DEFAULT 0
);

-- Inicijalni podaci: 8 kategorija
INSERT INTO categories (id, name, slug, icon, sort_order) VALUES
  (1, 'Motocikli',         'motocikli',         'motorcycle', 1),
  (2, 'Električna vozila', 'elektricna-vozila', 'zap',        2),
  (3, 'Kacige',            'kacige',            'shield',     3),
  (4, 'Odeća',             'odeca',             'shirt',      4),
  (5, 'Obuća',             'obuca',             'footprints', 5),
  (6, 'Gume',              'gume',              'circle',     6),
  (7, 'Delovi',            'delovi',            'wrench',     7),
  (8, 'Oprema',            'oprema',            'package',    8);

-- Reset sekvence da budući auto-insert krene od 9
SELECT setval('categories_id_seq', 8);

-- -------------------------------------------------------------
-- BRANDS (Marke / Proizvođači po kategoriji)
-- -------------------------------------------------------------
-- Napomena: kategorije Delovi (7) i Oprema (8) nemaju marke.
CREATE TABLE brands (
  id          serial PRIMARY KEY,
  category_id integer REFERENCES categories(id),
  name        varchar(100) NOT NULL,
  slug        varchar(100) NOT NULL,
  sort_order  integer DEFAULT 0,
  is_active   boolean DEFAULT true,
  UNIQUE (category_id, slug)
);

-- -------------------------------------------------------------
-- MODELS (samo za kategoriju Motocikli, category_id = 1)
-- -------------------------------------------------------------
CREATE TABLE models (
  id        serial PRIMARY KEY,
  brand_id  integer REFERENCES brands(id) ON DELETE CASCADE,
  name      varchar(100) NOT NULL,
  slug      varchar(100) NOT NULL,
  is_active boolean DEFAULT true,
  UNIQUE (brand_id, slug)
);
