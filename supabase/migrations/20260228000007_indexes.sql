-- =============================================================
-- Migracija 7: Indeksi za performanse
-- =============================================================

-- -------------------------------------------------------------
-- LISTINGS — najvažniji indeksi (query po filteru i sortiranju)
-- -------------------------------------------------------------
CREATE INDEX idx_listings_category   ON listings(category_id);
CREATE INDEX idx_listings_brand      ON listings(brand_id);
CREATE INDEX idx_listings_city       ON listings(city_id);
CREATE INDEX idx_listings_status     ON listings(status);
CREATE INDEX idx_listings_user       ON listings(user_id);
CREATE INDEX idx_listings_created_at ON listings(created_at DESC);
CREATE INDEX idx_listings_expires_at ON listings(expires_at);

-- Parcijalni indeks samo za promovisane oglase (mali skup redova)
CREATE INDEX idx_listings_promoted
  ON listings(promoted_until DESC)
  WHERE promoted_until IS NOT NULL;

-- Kompozitni indeks za listu po kategoriji + statusu (najčešći query)
CREATE INDEX idx_listings_category_status
  ON listings(category_id, status);

-- Kompozitni: kategorija + marka (URL /[kategorija]/[marka])
CREATE INDEX idx_listings_category_brand
  ON listings(category_id, brand_id);

-- Full-text search na naslovu oglasa (srpski je 'simple' za sada)
CREATE INDEX idx_listings_title_fts
  ON listings USING gin(to_tsvector('simple', title));

-- JSONB indeks za pretragu atributa (GIN za @> operator)
CREATE INDEX idx_listings_attributes ON listings USING gin(attributes);

-- -------------------------------------------------------------
-- LISTING_IMAGES
-- -------------------------------------------------------------
CREATE INDEX idx_listing_images_listing ON listing_images(listing_id);

-- -------------------------------------------------------------
-- CONVERSATIONS
-- -------------------------------------------------------------
CREATE INDEX idx_conversations_buyer    ON conversations(buyer_id);
CREATE INDEX idx_conversations_seller   ON conversations(seller_id);
CREATE INDEX idx_conversations_listing  ON conversations(listing_id);
CREATE INDEX idx_conversations_updated  ON conversations(updated_at DESC);

-- -------------------------------------------------------------
-- MESSAGES
-- -------------------------------------------------------------
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_messages_sender       ON messages(sender_id);
CREATE INDEX idx_messages_created_at   ON messages(created_at);

-- Parcijalni: samo nepročitane poruke (za badge notifikacija)
CREATE INDEX idx_messages_unread
  ON messages(conversation_id)
  WHERE is_read = false;

-- -------------------------------------------------------------
-- PROFILES
-- -------------------------------------------------------------
CREATE INDEX idx_profiles_city ON profiles(city_id);

-- -------------------------------------------------------------
-- BRANDS & MODELS
-- -------------------------------------------------------------
CREATE INDEX idx_brands_category ON brands(category_id);
CREATE INDEX idx_models_brand    ON models(brand_id);

-- -------------------------------------------------------------
-- WALLET_TRANSACTIONS
-- -------------------------------------------------------------
CREATE INDEX idx_wallet_transactions_user    ON wallet_transactions(user_id);
CREATE INDEX idx_wallet_transactions_listing ON wallet_transactions(listing_id);

-- -------------------------------------------------------------
-- LISTING_PROMOTIONS
-- -------------------------------------------------------------
CREATE INDEX idx_listing_promotions_listing ON listing_promotions(listing_id);
CREATE INDEX idx_listing_promotions_user    ON listing_promotions(user_id);
CREATE INDEX idx_listing_promotions_expires ON listing_promotions(expires_at);

-- -------------------------------------------------------------
-- REPORTS
-- -------------------------------------------------------------
CREATE INDEX idx_reports_listing ON reports(listing_id);
CREATE INDEX idx_reports_status  ON reports(status);
