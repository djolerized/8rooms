-- =============================================================
-- Migracija 6: reports, global_settings (sa inicijalnim podacima)
-- =============================================================

-- -------------------------------------------------------------
-- REPORTS (Prijave oglasa)
-- -------------------------------------------------------------
CREATE TABLE reports (
  id             serial PRIMARY KEY,
  listing_id     integer REFERENCES listings(id) ON DELETE CASCADE,
  reporter_email varchar(200) NOT NULL,
  reason         varchar(50) NOT NULL,
  message        text,
  status         varchar(30) DEFAULT 'pending',
  admin_note     text,
  created_at     timestamptz DEFAULT now(),
  updated_at     timestamptz DEFAULT now(),

  CONSTRAINT reports_reason_check
    CHECK (reason IN ('incorrect_info', 'already_sold', 'fraud', 'duplicate', 'other')),

  CONSTRAINT reports_status_check
    CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed'))
);

CREATE TRIGGER reports_updated_at
  BEFORE UPDATE ON reports
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- -------------------------------------------------------------
-- GLOBAL_SETTINGS (Globalna podešavanja platforme)
-- -------------------------------------------------------------
CREATE TABLE global_settings (
  key         varchar(100) PRIMARY KEY,
  value       text NOT NULL,
  description text,
  updated_at  timestamptz DEFAULT now()
);

CREATE TRIGGER global_settings_updated_at
  BEFORE UPDATE ON global_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Inicijalni podaci
INSERT INTO global_settings (key, value, description) VALUES
  ('listing_duration_days',        '60', 'Trajanje oglasa u danima'),
  ('promo_featured_duration_days', '30', 'Trajanje featured promocije u danima'),
  ('listings_limit_per_user',      '10', 'Maksimalan broj aktivnih oglasa po korisniku');
