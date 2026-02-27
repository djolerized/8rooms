-- =============================================================
-- Migracija 3: company_profiles, listings, listing_images
-- =============================================================

-- -------------------------------------------------------------
-- COMPANY_PROFILES (samo za korisnike sa is_company = true)
-- -------------------------------------------------------------
CREATE TABLE company_profiles (
  id            serial PRIMARY KEY,
  user_id       uuid UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  company_name  varchar(200) NOT NULL,
  pib           varchar(20),
  logo_url      text,
  phone_1       varchar(20),
  phone_2       varchar(20),
  address       varchar(200),
  city_id       integer REFERENCES cities(id),
  working_hours varchar(200),   -- npr. "Pon-Pet 09:00-17:00"
  website       varchar(200),
  description   text,
  created_at    timestamptz DEFAULT now()
);

-- -------------------------------------------------------------
-- LISTINGS (Oglasi)
-- -------------------------------------------------------------
CREATE TABLE listings (
  id               serial PRIMARY KEY,
  user_id          uuid REFERENCES profiles(id) ON DELETE SET NULL,
  category_id      integer NOT NULL REFERENCES categories(id),
  brand_id         integer REFERENCES brands(id),      -- nullable za Delovi/Oprema
  title            varchar(200) NOT NULL,
  description      text,
  price            numeric(12,2),
  price_currency   varchar(3) DEFAULT 'EUR',
  price_on_request boolean DEFAULT false,
  city_id          integer REFERENCES cities(id),
  condition        varchar(30),
  ev_subcategory   varchar(50),                        -- samo za el. vozila
  status           varchar(20) DEFAULT 'active',
  slug             varchar(250) UNIQUE NOT NULL,
  views_count      integer DEFAULT 0,
  attributes       jsonb DEFAULT '{}',
  promoted_until   timestamptz,
  promotion_type   varchar(50),
  created_at       timestamptz DEFAULT now(),
  updated_at       timestamptz DEFAULT now(),
  expires_at       timestamptz,

  CONSTRAINT listings_condition_check
    CHECK (condition IN ('novo', 'polovno_garancija', 'polovno') OR condition IS NULL),

  CONSTRAINT listings_status_check
    CHECK (status IN ('active', 'inactive', 'sold', 'pending', 'rejected')),

  CONSTRAINT listings_currency_check
    CHECK (price_currency IN ('EUR', 'RSD')),

  CONSTRAINT listings_promotion_type_check
    CHECK (promotion_type IN ('featured', 'bump') OR promotion_type IS NULL),

  -- Cena je obavezna ako nije "po dogovoru"
  CONSTRAINT listings_price_check
    CHECK (price_on_request = true OR price IS NOT NULL)
);

CREATE TRIGGER listings_updated_at
  BEFORE UPDATE ON listings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- -------------------------------------------------------------
-- LISTING_IMAGES (Slike oglasa)
-- Max 12 po oglasu — validacija na aplikativnom nivou.
-- -------------------------------------------------------------
CREATE TABLE listing_images (
  id         serial PRIMARY KEY,
  listing_id integer NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  url        text NOT NULL,
  "order"    integer DEFAULT 0,      -- redosled prikaza
  is_primary boolean DEFAULT false,  -- naslovna slika
  created_at timestamptz DEFAULT now()
);
