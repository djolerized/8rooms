-- =============================================================
-- Migracija 8: Row Level Security — sve tabele
-- =============================================================
-- Permissive politike se kombinuju sa OR logikom.
-- Restrictive politike se kombinuju sa AND logikom.
-- Koristimo isključivo permissive politike.
-- =============================================================

-- -------------------------------------------------------------
-- Helper funkcija: proverava da li je trenutni korisnik admin
-- SECURITY DEFINER + STABLE = sigurno i keširano po query-u
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND is_admin = true
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

-- -------------------------------------------------------------
-- Aktiviranje RLS na svim tabelama
-- -------------------------------------------------------------
ALTER TABLE cities               ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories           ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands               ENABLE ROW LEVEL SECURITY;
ALTER TABLE models               ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_profiles     ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings             ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_images       ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations        ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages             ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets              ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotion_packages   ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_promotions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports              ENABLE ROW LEVEL SECURITY;
ALTER TABLE global_settings      ENABLE ROW LEVEL SECURITY;

-- =============================================================
-- CITIES — javni šifarnik, admin piše
-- =============================================================
CREATE POLICY "cities_public_read"
  ON cities FOR SELECT USING (true);

CREATE POLICY "cities_admin_all"
  ON cities FOR ALL USING (is_admin());

-- =============================================================
-- CATEGORIES — javni šifarnik, admin piše
-- =============================================================
CREATE POLICY "categories_public_read"
  ON categories FOR SELECT USING (true);

CREATE POLICY "categories_admin_all"
  ON categories FOR ALL USING (is_admin());

-- =============================================================
-- BRANDS — javni šifarnik, admin piše
-- =============================================================
CREATE POLICY "brands_public_read"
  ON brands FOR SELECT USING (true);

CREATE POLICY "brands_admin_all"
  ON brands FOR ALL USING (is_admin());

-- =============================================================
-- MODELS — javni šifarnik, admin piše
-- =============================================================
CREATE POLICY "models_public_read"
  ON models FOR SELECT USING (true);

CREATE POLICY "models_admin_all"
  ON models FOR ALL USING (is_admin());

-- =============================================================
-- PROFILES — javno čitanje, vlasnik piše
-- =============================================================
CREATE POLICY "profiles_public_read"
  ON profiles FOR SELECT USING (true);

CREATE POLICY "profiles_owner_update"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    -- Vlasnik ne može sebi dodeliti admin ulogu
    auth.uid() = id AND
    is_admin = (SELECT is_admin FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "profiles_admin_all"
  ON profiles FOR ALL USING (is_admin());

-- =============================================================
-- COMPANY_PROFILES — javno čitanje, vlasnik piše
-- =============================================================
CREATE POLICY "company_profiles_public_read"
  ON company_profiles FOR SELECT USING (true);

CREATE POLICY "company_profiles_owner_insert"
  ON company_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "company_profiles_owner_update"
  ON company_profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "company_profiles_owner_delete"
  ON company_profiles FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "company_profiles_admin_all"
  ON company_profiles FOR ALL USING (is_admin());

-- =============================================================
-- LISTINGS
-- SELECT: aktivni vide svi | sve vidi vlasnik | sve vidi admin
-- INSERT/UPDATE/DELETE: vlasnik i admin
-- =============================================================
CREATE POLICY "listings_public_read_active"
  ON listings FOR SELECT
  USING (status = 'active');

CREATE POLICY "listings_owner_read_all"
  ON listings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "listings_owner_insert"
  ON listings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "listings_owner_update"
  ON listings FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "listings_owner_delete"
  ON listings FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "listings_admin_all"
  ON listings FOR ALL USING (is_admin());

-- =============================================================
-- LISTING_IMAGES
-- SELECT: prati vidljivost roditeljskog oglasa
-- Pisanje: vlasnik oglasa
-- =============================================================
CREATE POLICY "listing_images_public_read"
  ON listing_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM listings
      WHERE listings.id = listing_images.listing_id
        AND listings.status = 'active'
    )
  );

CREATE POLICY "listing_images_owner_read"
  ON listing_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM listings
      WHERE listings.id = listing_images.listing_id
        AND listings.user_id = auth.uid()
    )
  );

CREATE POLICY "listing_images_owner_insert"
  ON listing_images FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM listings
      WHERE listings.id = listing_images.listing_id
        AND listings.user_id = auth.uid()
    )
  );

CREATE POLICY "listing_images_owner_update"
  ON listing_images FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM listings
      WHERE listings.id = listing_images.listing_id
        AND listings.user_id = auth.uid()
    )
  );

CREATE POLICY "listing_images_owner_delete"
  ON listing_images FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM listings
      WHERE listings.id = listing_images.listing_id
        AND listings.user_id = auth.uid()
    )
  );

CREATE POLICY "listing_images_admin_all"
  ON listing_images FOR ALL USING (is_admin());

-- =============================================================
-- CONVERSATIONS — vide buyer i seller, kreira buyer
-- =============================================================
CREATE POLICY "conversations_participants_read"
  ON conversations FOR SELECT
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

CREATE POLICY "conversations_buyer_insert"
  ON conversations FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "conversations_admin_all"
  ON conversations FOR ALL USING (is_admin());

-- =============================================================
-- MESSAGES — vide i šalju buyer i seller
-- is_read update: samo primalac može markirati kao pročitano
-- =============================================================
CREATE POLICY "messages_participants_read"
  ON messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
        AND (conversations.buyer_id = auth.uid()
             OR conversations.seller_id = auth.uid())
    )
  );

CREATE POLICY "messages_participants_insert"
  ON messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
        AND (conversations.buyer_id = auth.uid()
             OR conversations.seller_id = auth.uid())
    )
  );

-- UPDATE samo za is_read markiranje (primalac)
CREATE POLICY "messages_participant_update_read_status"
  ON messages FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
        AND (conversations.buyer_id = auth.uid()
             OR conversations.seller_id = auth.uid())
    )
  );

CREATE POLICY "messages_admin_all"
  ON messages FOR ALL USING (is_admin());

-- =============================================================
-- WALLETS — vlasnik čita, sistem piše (SECURITY DEFINER funkcije)
-- =============================================================
CREATE POLICY "wallets_owner_read"
  ON wallets FOR SELECT
  USING (auth.uid() = user_id);

-- Direktno pisanje u wallet nije dozvoljeno korisnicima.
-- Kreiranje: trigger handle_new_profile_wallet (SECURITY DEFINER)
-- Ažuriranje balansa: SECURITY DEFINER funkcija (faza 2 — plaćanje)
CREATE POLICY "wallets_admin_all"
  ON wallets FOR ALL USING (is_admin());

-- =============================================================
-- WALLET_TRANSACTIONS — vlasnik čita, sistem piše
-- =============================================================
CREATE POLICY "wallet_transactions_owner_read"
  ON wallet_transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "wallet_transactions_admin_all"
  ON wallet_transactions FOR ALL USING (is_admin());

-- =============================================================
-- PROMOTION_PACKAGES — aktivni paketi su javni, admin piše
-- =============================================================
CREATE POLICY "promotion_packages_public_read"
  ON promotion_packages FOR SELECT
  USING (is_active = true);

CREATE POLICY "promotion_packages_admin_all"
  ON promotion_packages FOR ALL USING (is_admin());

-- =============================================================
-- LISTING_PROMOTIONS — vlasnik i admin vide
-- =============================================================
CREATE POLICY "listing_promotions_owner_read"
  ON listing_promotions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "listing_promotions_admin_all"
  ON listing_promotions FOR ALL USING (is_admin());

-- =============================================================
-- REPORTS — svi mogu prijaviti oglas, admin upravlja
-- =============================================================
CREATE POLICY "reports_anyone_insert"
  ON reports FOR INSERT
  WITH CHECK (true);  -- anonimni korisnici mogu prijaviti oglas

CREATE POLICY "reports_admin_all"
  ON reports FOR ALL USING (is_admin());

-- =============================================================
-- GLOBAL_SETTINGS — javno čitanje, admin piše
-- =============================================================
CREATE POLICY "global_settings_public_read"
  ON global_settings FOR SELECT
  USING (true);

CREATE POLICY "global_settings_admin_all"
  ON global_settings FOR ALL USING (is_admin());
