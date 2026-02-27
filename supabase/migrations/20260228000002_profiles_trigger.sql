-- =============================================================
-- Migracija 2: profiles + trigger (kreira se na auth.users INSERT)
-- =============================================================

-- -------------------------------------------------------------
-- Utility funkcija: automatski update updated_at kolone
-- Koristi se u svim tabelama koje imaju updated_at.
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -------------------------------------------------------------
-- PROFILES (proširenje auth.users)
-- -------------------------------------------------------------
CREATE TABLE profiles (
  id                   uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name         varchar(100) NOT NULL,
  phone                varchar(20),
  city_id              integer REFERENCES cities(id),
  address              varchar(200),
  avatar_url           text,
  is_company           boolean DEFAULT false,
  is_admin             boolean DEFAULT false,
  is_banned            boolean DEFAULT false,
  custom_listing_limit integer,         -- NULL = koristi globalni limit
  created_at           timestamptz DEFAULT now(),
  updated_at           timestamptz DEFAULT now()
);

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- -------------------------------------------------------------
-- TRIGGER: automatski kreira profile na registraciji
-- display_name se uzima iz raw_user_meta_data (šalje ga frontend),
-- fallback je prefiks email adrese.
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(TRIM(NEW.raw_user_meta_data->>'display_name'), ''),
      SPLIT_PART(NEW.email, '@', 1)
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
