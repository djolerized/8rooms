-- Tabela za H1 naslov i tagline po kategoriji (admin upravljanje)
CREATE TABLE category_content (
  id            serial PRIMARY KEY,
  category_id   integer UNIQUE REFERENCES categories(id) ON DELETE CASCADE,
  h1_line1      varchar(200) NOT NULL DEFAULT 'Kupi ili prodaj',
  h1_highlight  varchar(100) NOT NULL DEFAULT 'oglas',
  h1_line2      varchar(200) NOT NULL DEFAULT 'u Srbiji',
  tagline       varchar(300),
  updated_at    timestamptz DEFAULT now()
);

-- RLS
ALTER TABLE category_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read" ON category_content FOR SELECT USING (true);
CREATE POLICY "Admin write" ON category_content FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
);

-- Inicijalni podaci za sve kategorije
INSERT INTO category_content (category_id, h1_line1, h1_highlight, h1_line2, tagline) VALUES
(1, 'Kupi ili prodaj', 'motocikl', 'u Srbiji', 'Najveci izbor motocikala na jednom mestu'),
(2, 'Pronadi elektricno', 'vozilo', 'za tebe', 'Buducnost je elektricna — oglasi za e-vozila'),
(3, 'Zastiti svoju', 'glavu', 'uz pravu kacigu', 'Novi i polovan kacige svih brendova'),
(4, 'Obuci se za', 'voznju', 'kao profesionalac', 'Moto jakne, pantalone i kombinezoni'),
(5, 'Prava obuca za', 'svaku voznju', '', 'Moto cizme i patike za svaki teren'),
(6, 'Pronadi prave', 'gume', 'za tvoj motor', 'Prednje, zadnje, za svaki model'),
(7, 'Originalni', 'delovi', 'po dobroj ceni', 'Delovi za sve marke i modele motocikala'),
(8, 'Sva moto', 'oprema', 'na jednom mestu', 'GPS, torbe, brave i sve sto ti treba'),
(9, 'Kupi ili prodaj', 'kvad', 'u Srbiji', 'Sportski, radni, deciji i elektricni kvadovi');
