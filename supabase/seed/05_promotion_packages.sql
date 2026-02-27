-- =============================================================
-- Seed 05: Paketi promocija
--
-- Cene su u RSD (srpski dinar) — kredit koji se oduzima iz
-- korisničkog walleta.
--
-- Tipovi:
--   featured  — oglas se prikazuje iznad organskih rezultata
--               tokom duration_days dana
--   bump      — jednokratno pomeranje oglasa na vrh liste
--               (duration_days = NULL, nema isteka)
-- =============================================================

INSERT INTO promotion_packages (id, name, type, duration_days, price, is_active) VALUES
  (1, 'Istaknuti oglas 7 dana',   'featured',  7,    990.00, true),
  (2, 'Istaknuti oglas 14 dana',  'featured',  14,  1790.00, true),
  (3, 'Istaknuti oglas 30 dana',  'featured',  30,  2990.00, true),
  (4, 'Bump — pomeri na vrh',     'bump',      NULL, 290.00, true)
ON CONFLICT (id) DO NOTHING;

-- Osiguraj da auto-increment sekvenca krene ispravno nakon seed-a
SELECT setval('promotion_packages_id_seq', 4, true);
