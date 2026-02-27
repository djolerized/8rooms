-- =============================================================
-- Migracija 4: conversations, messages
-- =============================================================

-- -------------------------------------------------------------
-- CONVERSATIONS (Razgovori između kupca i prodavca)
-- Jedan razgovor po oglasu po kupcu (UNIQUE constraint).
-- Soft-delete korisnika (is_banned) se preferuje nad hard-delete,
-- pa ne postavljamo CASCADE na buyer/seller — RESTRICT sprečava
-- brisanje profila dok postoje konverzacije.
-- -------------------------------------------------------------
CREATE TABLE conversations (
  id         serial PRIMARY KEY,
  listing_id integer REFERENCES listings(id) ON DELETE SET NULL,
  buyer_id   uuid NOT NULL REFERENCES profiles(id),
  seller_id  uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),

  UNIQUE (listing_id, buyer_id),

  CONSTRAINT conversations_different_users
    CHECK (buyer_id <> seller_id)
);

CREATE TRIGGER conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- -------------------------------------------------------------
-- MESSAGES (Poruke unutar razgovora)
-- -------------------------------------------------------------
CREATE TABLE messages (
  id              serial PRIMARY KEY,
  conversation_id integer NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       uuid NOT NULL REFERENCES profiles(id),
  content         text NOT NULL,
  is_read         boolean DEFAULT false,
  created_at      timestamptz DEFAULT now()
);

-- Trigger koji ažurira conversations.updated_at na novu poruku
CREATE OR REPLACE FUNCTION update_conversation_on_message()
RETURNS trigger AS $$
BEGIN
  UPDATE conversations SET updated_at = now() WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER messages_update_conversation
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION update_conversation_on_message();
