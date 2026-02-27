-- =============================================================
-- Migracija 5: wallets trigger, wallet_transactions,
--              promotion_packages, listing_promotions
-- =============================================================

-- -------------------------------------------------------------
-- WALLETS (Stanje kredita korisnika)
-- -------------------------------------------------------------
CREATE TABLE wallets (
  id         serial PRIMARY KEY,
  user_id    uuid UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  balance    numeric(10,2) DEFAULT 0.00 NOT NULL,
  updated_at timestamptz DEFAULT now(),

  CONSTRAINT wallets_balance_non_negative CHECK (balance >= 0)
);

CREATE TRIGGER wallets_updated_at
  BEFORE UPDATE ON wallets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Automatski kreira wallet pri kreiranju profila
CREATE OR REPLACE FUNCTION handle_new_profile_wallet()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.wallets (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_profile_created_wallet
  AFTER INSERT ON profiles
  FOR EACH ROW EXECUTE FUNCTION handle_new_profile_wallet();

-- -------------------------------------------------------------
-- WALLET_TRANSACTIONS (Istorija transakcija)
-- amount > 0: uplata/refund; amount < 0: trošak promocije
-- -------------------------------------------------------------
CREATE TABLE wallet_transactions (
  id          serial PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount      numeric(10,2) NOT NULL,
  type        varchar(30) NOT NULL,
  description text,
  listing_id  integer REFERENCES listings(id) ON DELETE SET NULL,
  created_at  timestamptz DEFAULT now(),

  CONSTRAINT wallet_transactions_type_check
    CHECK (type IN ('deposit', 'promotion_purchase', 'refund'))
);

-- -------------------------------------------------------------
-- PROMOTION_PACKAGES (Paketi promocija — definiše admin)
-- -------------------------------------------------------------
CREATE TABLE promotion_packages (
  id            serial PRIMARY KEY,
  name          varchar(100) NOT NULL,
  type          varchar(30) NOT NULL,
  duration_days integer,           -- NULL za bump (jednokratno)
  price         numeric(10,2) NOT NULL,
  is_active     boolean DEFAULT true,

  CONSTRAINT promotion_packages_type_check
    CHECK (type IN ('featured', 'bump')),

  CONSTRAINT promotion_packages_price_positive
    CHECK (price > 0)
);

-- -------------------------------------------------------------
-- LISTING_PROMOTIONS (Kupljene/aktivirane promocije)
-- -------------------------------------------------------------
CREATE TABLE listing_promotions (
  id             serial PRIMARY KEY,
  listing_id     integer NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  user_id        uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  package_id     integer REFERENCES promotion_packages(id),
  transaction_id integer REFERENCES wallet_transactions(id),
  started_at     timestamptz DEFAULT now(),
  expires_at     timestamptz           -- NULL za bump (nema isteka)
);
