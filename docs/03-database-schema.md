# motooglasi.rs — Šema Baze Podataka (Supabase / PostgreSQL)

---

## Tabele

### `cities` — Gradovi Srbije
```sql
id          serial PRIMARY KEY
name        varchar(100) NOT NULL
region      varchar(100)
slug        varchar(100) UNIQUE NOT NULL
is_popular  boolean DEFAULT false   -- prikazuje se na vrhu liste
is_active   boolean DEFAULT true    -- admin može sakriti grad
```

---

### `profiles` — Proširenje Supabase auth.users
Automatski se kreira trigger-om kada se novi korisnik registruje.

```sql
id              uuid PRIMARY KEY REFERENCES auth.users(id)
display_name    varchar(100) NOT NULL
phone           varchar(20)
city_id         integer REFERENCES cities(id)
address         varchar(200)           -- ulica i broj, nije obavezno
avatar_url      text
is_company      boolean DEFAULT false
is_admin        boolean DEFAULT false
is_banned       boolean DEFAULT false  -- admin može banovati korisnika
custom_listing_limit integer           -- NULL = koristi globalni limit
onboarding_completed boolean DEFAULT false  -- postavljeno na true nakon onboardinga
created_at      timestamptz DEFAULT now()
updated_at      timestamptz DEFAULT now()
```

---

### `company_profiles` — Firmeni profil (samo za is_company = true)
```sql
id              serial PRIMARY KEY
user_id         uuid UNIQUE REFERENCES profiles(id)
company_name    varchar(200) NOT NULL
pib             varchar(20)
logo_url        text
phone_1         varchar(20)
phone_2         varchar(20)
address         varchar(200)
city_id         integer REFERENCES cities(id)
working_hours   varchar(200)           -- npr. "Pon-Pet 09:00-17:00"
website         varchar(200)
description     text
created_at      timestamptz DEFAULT now()
```

---

### `categories` — Kategorije oglasa
```sql
id          serial PRIMARY KEY
name        varchar(100) NOT NULL
slug        varchar(100) UNIQUE NOT NULL
icon        varchar(50)                -- naziv ikone (npr. "motorcycle")
sort_order  integer DEFAULT 0
```

Inicijalni podaci:
| id | name | slug |
|----|------|------|
| 1 | Motocikli | motocikli |
| 2 | Električna vozila | elektricna-vozila |
| 3 | Kacige | kacige |
| 4 | Odeća | odeca |
| 5 | Obuća | obuca |
| 6 | Gume | gume |
| 7 | Delovi | delovi |
| 8 | Oprema | oprema |

---

### `brands` — Marke / Proizvođači (po kategoriji)
```sql
id              serial PRIMARY KEY
category_id     integer REFERENCES categories(id)
name            varchar(100) NOT NULL
slug            varchar(100) NOT NULL
sort_order      integer DEFAULT 0
is_active       boolean DEFAULT true    -- admin može deaktivirati

UNIQUE (category_id, slug)
```

Napomena: Delovi i Oprema nemaju marke (nema potkategorije u URL-u).

---

### `listings` — Oglasi
```sql
id              serial PRIMARY KEY
user_id         uuid REFERENCES profiles(id)
category_id     integer REFERENCES categories(id)
brand_id        integer REFERENCES brands(id)    -- nullable za Delovi/Oprema
title           varchar(200) NOT NULL
description     text
price           numeric(12,2)
price_currency  varchar(3) DEFAULT 'EUR'         -- 'EUR' ili 'RSD'
price_on_request boolean DEFAULT false           -- "po dogovoru"
city_id         integer REFERENCES cities(id)
condition       varchar(30)                      -- 'novo' | 'polovno_garancija' | 'polovno'
ev_subcategory  varchar(50)                      -- samo za el. vozila: 'elektricni-motor' itd.
status          varchar(20) DEFAULT 'active'     -- active | inactive | sold | pending | rejected
slug            varchar(250) UNIQUE NOT NULL
views_count     integer DEFAULT 0
attributes      jsonb DEFAULT '{}'               -- polja specifična za kategoriju
promoted_until  timestamptz                      -- NULL = nije promovisan
promotion_type  varchar(50)                      -- 'featured' | 'bump' | NULL
created_at      timestamptz DEFAULT now()
updated_at      timestamptz DEFAULT now()
expires_at      timestamptz                      -- može biti custom (admin override)
```

---

### `listing_images` — Slike oglasa
```sql
id          serial PRIMARY KEY
listing_id  integer REFERENCES listings(id) ON DELETE CASCADE
url         text NOT NULL
order       integer DEFAULT 0              -- redosled prikaza
is_primary  boolean DEFAULT false          -- naslovna slika
created_at  timestamptz DEFAULT now()
```

Max 12 slika po oglasu — validacija na aplikativnom nivou.

---

## Zajednička polja svih oglasa

Ova polja su direktne kolone u tabeli `listings` (ne u JSONB):

```
title, description, price, price_currency, price_on_request,
city_id, status, condition
```

### `condition` vrednosti (sve kategorije)
- `novo` — Novo
- `polovno_garancija` — Polovno sa garancijom
- `polovno` — Polovno

---

## Attributes JSONB — Polja po kategoriji

Svaka kategorija ima svoja specifična polja koja se čuvaju u `listings.attributes` kao JSONB.

---

### Motocikli
Valuta: **EUR**

```json
{
  "brand": "BMW",
  "model": "R 12",
  "year": 2022,
  "motorcycle_type": "Naked",
  "power_kw": 95,
  "engine_cc": 1254,
  "mileage": 15000,
  "transmission": "Manuelni",
  "color": "Crna",
  "registration_until": "2025-06",
  "not_registered": false,
  "extra_equipment": ["ABS", "Grejači ruku", "TCS"]
}
```

Vrednosti za `motorcycle_type`: Naked, Sport, Touring, Enduro, Cross, Scooter, Chopper/Cruiser, Adventure, Café Racer, Klasični

Vrednosti za `transmission`: Manuelni, Automatski, Semi-automatski

---

### Električna vozila
Valuta: **EUR**

Podkategorije (čuvaju se u `listings.ev_subcategory`):
- `elektricni-motor`
- `elektricni-tricikl`
- `elektricni-kvad`
- `elektricni-trotinet`
- `elektricni-bicikl`

**Za električne motore** — marka se bira iz dropdown liste (ista kao motocikli).
**Za ostala električna vozila** — marka je slobodan input.

```json
{
  "brand": "Zero",
  "model": "SR/F",
  "year": 2023,
  "battery_kwh": 14.4,
  "range_km": 200,
  "charging_time": "4h",
  "charger_type": "Type 2",
  "max_speed_kmh": 200,
  "power_kw": 82,
  "battery_warranty": "5 godina",
  "charge_cycles": 1500
}
```

`charge_cycles` je opciono polje.

---

### Kacige
Valuta: **EUR ili RSD**

```json
{
  "brand": "Arai",
  "model": "Quantic",
  "helmet_type": "Integralna",
  "size": "L"
}
```

Vrednosti za `helmet_type`: Integralna, Jet (Otvorena), Modular (Preklopna), Off-road/MX, Dual Sport

---

### Odeća
Valuta: **EUR ili RSD**

```json
{
  "clothing_type": "Jakna",
  "brand": "Alpinestars",
  "size": "XL",
  "gender": "Muško",
  "material": "Koža"
}
```

Vrednosti za `clothing_type`: Jakna, Pantalone, Pojas, Rukavice, Aktivni veš

Vrednosti za `material`: Koža, Tekstil, Kombinirano

Vrednosti za `gender`: Muško, Žensko, Unisex

---

### Obuća
Valuta: **EUR ili RSD**

```json
{
  "boot_type": "Touring",
  "brand": "Sidi",
  "size_eu": 44,
  "gender": "Muško"
}
```

Vrednosti za `boot_type`: Touring, Sport/Racing, Adventure/Off-road, Urban/Casual, MX/Enduro

---

### Gume
Valuta: **EUR ili RSD**

```json
{
  "brand": "Mitas",
  "width": 120,
  "aspect_ratio": 70,
  "rim_size": 17,
  "position": "Prednja"
}
```

Vrednosti za `position`: Prednja, Zadnja, Univerzalna

Dimenzija se prikazuje kao: `120/70 R17`

---

### Delovi
Valuta: **EUR ili RSD**

```json
{
  "compatible_brand": "BMW"
}
```

`compatible_brand` koristi istu listu marki kao motocikli (dropdown).

---

### Oprema
Valuta: **EUR ili RSD**

```json
{
  "equipment_type": "GPS nosač"
}
```

Vrednosti za `equipment_type`: GPS i navigacija, Torbe i kofera, Brave i sigurnost, Komunikacija (Bluetooth), Zaštita za motor, Ostala oprema

---

## Poruke

### `conversations` — Razgovori
```sql
id          serial PRIMARY KEY
listing_id  integer REFERENCES listings(id)
buyer_id    uuid REFERENCES profiles(id)
seller_id   uuid REFERENCES profiles(id)
created_at  timestamptz DEFAULT now()
updated_at  timestamptz DEFAULT now()

UNIQUE (listing_id, buyer_id)              -- jedan razgovor po oglasu po kupcu
```

### `messages` — Poruke
```sql
id                  serial PRIMARY KEY
conversation_id     integer REFERENCES conversations(id) ON DELETE CASCADE
sender_id           uuid REFERENCES profiles(id)
content             text NOT NULL
is_read             boolean DEFAULT false
created_at          timestamptz DEFAULT now()
```

---

## Wallet sistem

### `wallets` — Stanje kredita korisnika
```sql
id          serial PRIMARY KEY
user_id     uuid UNIQUE REFERENCES profiles(id)
balance     numeric(10,2) DEFAULT 0.00
updated_at  timestamptz DEFAULT now()
```

### `wallet_transactions` — Istorija transakcija
```sql
id              serial PRIMARY KEY
user_id         uuid REFERENCES profiles(id)
amount          numeric(10,2) NOT NULL       -- pozitivno = uplata, negativno = trošak
type            varchar(30) NOT NULL         -- 'deposit' | 'promotion_purchase' | 'refund'
description     text
listing_id      integer REFERENCES listings(id)  -- nullable
created_at      timestamptz DEFAULT now()
```

---

## Promocije

### `promotion_packages` — Paketi promocija
```sql
id              serial PRIMARY KEY
name            varchar(100) NOT NULL        -- npr. "Istaknuti oglas 7 dana"
type            varchar(30) NOT NULL         -- 'featured' | 'bump'
duration_days   integer                      -- NULL za bump (jednokratno)
price           numeric(10,2) NOT NULL
is_active       boolean DEFAULT true
```

### `listing_promotions` — Kupljene promocije
```sql
id                  serial PRIMARY KEY
listing_id          integer REFERENCES listings(id)
user_id             uuid REFERENCES profiles(id)
package_id          integer REFERENCES promotion_packages(id)
transaction_id      integer REFERENCES wallet_transactions(id)
started_at          timestamptz DEFAULT now()
expires_at          timestamptz
```

---

## Logika generisanja slug-a i naslova oglasa

Slug se automatski generiše pri kreiranju oglasa. Format: `{segmenti}-{hash}` gde je hash 6 nasumičnih alfanumeričkih karaktera (velika/mala slova + brojevi).

| Kategorija | Format slug-a | Primer |
|-----------|---------------|--------|
| Motocikli | `marka-model-godina-grad-hash` | `honda-nc700x-2013-beograd-aB3cD4` |
| Električna vozila | `marka-model-godina-grad-hash` | `zero-srf-2022-novi-sad-xY9z12` |
| Kacige | `marka-tip-grad-hash` | `arai-integralna-beograd-aDs34f` |
| Odeća | `marka-tip-pol-grad-hash` | `revit-jakna-zenska-sabac-aR2adc` |
| Obuća | `marka-tip-grad-hash` | `oxford-cizme-beograd-Cv1dd2` |
| Gume | `sirina-visina-precnik-grad-hash` | `190-70-r16-subotica-3aVad3` |
| Delovi | `marka-naziv-grad-hash` | `bmw-auspuh-sabac-4Cvv11` |
| Oprema | `tip-naziv-grad-hash` | `gps-navigacija-jagodina-C216yd` |

**Napomene:**
- Svi segmenti se konvertuju u lowercase, razmaci u `-`, srpska slova u latinicu (č→c, š→s, ž→z, ć→c, đ→dj)
- Hash je 6 nasumičnih karaktera — sprečava duplicate slug-ove
- Naslov oglasa prati istu logiku ali bez hash-a i sa razmacima: `Honda NC700X 2013 Beograd`

---

| Tabela | Čitanje | Pisanje |
|--------|---------|---------|
| `listings` (active) | Svi | Samo vlasnik |
| `listings` (ostali statusi) | Vlasnik + Admin | Vlasnik + Admin |
| `profiles` | Svi | Samo vlasnik |
| `company_profiles` | Svi | Samo vlasnik |
| `conversations` | Buyer + Seller | Buyer (create) |
| `messages` | Buyer + Seller | Buyer + Seller |
| `wallets` | Samo vlasnik | Sistem (functions) |
| `wallet_transactions` | Samo vlasnik | Sistem (functions) |

---

## Dodatne tabele

### `models` — Modeli motocikala
Postoji samo za kategoriju Motocikli. Vezani su za marku.

```sql
id          serial PRIMARY KEY
brand_id    integer REFERENCES brands(id) ON DELETE CASCADE
name        varchar(100) NOT NULL
slug        varchar(100) NOT NULL
is_active   boolean DEFAULT true

UNIQUE (brand_id, slug)
```

---

### `reports` — Prijave oglasa

```sql
id              serial PRIMARY KEY
listing_id      integer REFERENCES listings(id) ON DELETE CASCADE
reporter_email  varchar(200) NOT NULL
reason          varchar(50) NOT NULL    -- vrednosti ispod
message         text
status          varchar(30) DEFAULT 'pending'  -- pending | reviewed | resolved | dismissed
admin_note      text
created_at      timestamptz DEFAULT now()
updated_at      timestamptz DEFAULT now()
```

Vrednosti za `reason`:
- `incorrect_info` — Netačni podaci
- `already_sold` — Oglas je već prodat
- `fraud` — Sumnja na prevaru
- `duplicate` — Više stvari na jednom oglasu
- `other` — Ostalo

---

### `directory_listings` — Moto Adresar
```sql
id              serial PRIMARY KEY
name            varchar(200) NOT NULL
type            varchar(50) NOT NULL        -- vrednosti ispod
address         varchar(200)
city_id         integer REFERENCES cities(id)
lat             numeric(10,7)               -- geografska širina
lng             numeric(10,7)               -- geografska dužina
phone           varchar(20)
website         varchar(200)
description     text
logo_url        text
is_promoted     boolean DEFAULT false       -- istaknuto na mapi
is_active       boolean DEFAULT true
created_at      timestamptz DEFAULT now()
updated_at      timestamptz DEFAULT now()
```

Vrednosti za `type`:
- `servis` — Servis motocikala
- `prodavnica` — Prodavnica i salon
- `skola` — Škola vožnje
- `rental` — Iznajmljivanje motocikala
- `oprema` — Prodavnica opreme i delova
- `ostalo` — Ostalo

---

```sql
key         varchar(100) PRIMARY KEY
value       text NOT NULL
description text
updated_at  timestamptz DEFAULT now()
```

Inicijalni podaci:
| key | value | description |
|-----|-------|-------------|
| listing_duration_days | 60 | Trajanje oglasa u danima |
| promo_featured_duration_days | 30 | Trajanje featured promocije |
| listings_limit_per_user | 10 | Max aktivnih oglasa po korisniku |

---

## Indeksi (Performance)

```sql
CREATE INDEX idx_listings_category ON listings(category_id);
CREATE INDEX idx_listings_brand ON listings(brand_id);
CREATE INDEX idx_listings_city ON listings(city_id);
CREATE INDEX idx_listings_status ON listings(status);
CREATE INDEX idx_listings_promoted ON listings(promoted_until) WHERE promoted_until IS NOT NULL;
CREATE INDEX idx_listings_user ON listings(user_id);
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_conversations_buyer ON conversations(buyer_id);
CREATE INDEX idx_conversations_seller ON conversations(seller_id);
```
