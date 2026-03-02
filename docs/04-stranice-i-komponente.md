# motooglasi.rs — Specifikacija Stranica i Komponenti

---

## i18n — Višejezičnost

Sajt je inicijalno na **srpskom jeziku**. Arhitektura mora podržati dodavanje novih jezika bez refaktoringa.

**Podržani jezici (planirano):**
- `sr` — Srpski (default)
- `hr` — Hrvatski
- `bs` — Bosanski
- `sl` — Slovenački
- `me` — Crnogorski
- `mk` — Makedonski

**Implementacija:**
- Koristiti `next-intl` biblioteku
- Svi tekstovi u UI idu kroz translation fajlove (`/messages/sr.json`, itd.)
- URL struktura ostaje bez locale prefixa za srpski (default), opciono `/{locale}/` za ostale
- Datumi, brojevi i valute se formatiraju prema locale-u

---

## Layout komponente (globalne)

### `<Header>`
- Logo (levo)
- Navigacioni linkovi po kategorijama: Motocikli | El. Vozila | Kacige | Odeća | Obuća | Gume | Delovi | Oprema
- Dugme "Postavi oglas" (istaknuto)
- Ako je korisnik ulogovan: Avatar + dropdown (Moj nalog, Moji oglasi, Poruke, Odjava)
- Ako nije ulogovan: "Prijava" i "Registracija"
- Na mobilnom: hamburger meni

### `<Footer>`
- Logo
- Linkovi: O nama, Kontakt, Uslovi korišćenja, Politika privatnosti
- Kategorije (linkovi)
- Copyright

---

## Stranice

---

### `/` — Homepage

**Sekcije:**

1. **Hero pretraga — mobile.de stil**

   Dva načina pretrage u kombinaciji:

   **Tekstualna pretraga (gornji red):**
   - Veliko polje za unos ključnih reči sa placeholder tekstom
   - Dugme za pretragu (desno)
   - URL se ne menja (client-side pretraga)

   **Strukturirana pretraga sa dropdown filterima (donji red):**
   - Leva strana: ikonice kategorija (vertikalni tab) — klik menja dostupne filtere
   - Filteri se menjaju po odabranoj kategoriji, ali uvek postoje:
     - **Marka** — dropdown
     - **Model** — dropdown (zavisi od marke)
     - **Cena do** — dropdown sa predefinisanim vrednostima
     - **Grad** — dropdown
   - Za motocikle se dodaju: Godište od, Kubikaža do, Kilometraža do
   - Dugme **"Pretraži N oglasa"** — prikazuje broj rezultata u realnom vremenu
   - Link "Više filtera" — otvara proširene filtere
   - Link "Resetuj"

   **URL logika:**
   - Odabir kategorije menja URL na `/motocikli`
   - Odabir marke menja URL na `/motocikli/harley-davidson`
   - Tekstualna pretraga i ostali filteri ne menjaju URL

2. **Istaknuti oglasi** (prikazuje se samo ako postoje promovisan oglasi)
   - Naslov sekcije: "Istaknuti oglasi"
   - Grid prikaz kartica oglasa
   - Max 8 istaknutih oglasa

3. **Najnoviji oglasi**
   - Naslov sekcije: "Najnoviji oglasi"
   - Grid prikaz kartica oglasa, sortirano po `created_at DESC`
   - Paginacija ili "Učitaj više" dugme

**SEO:**
- Title: `motooglasi.rs — Oglasi za motocikle, opremu i delove u Srbiji`
- Description: `Kupi ili prodaj motocikl, kacigu, opremu i delove. Najveći srpski oglasnik za motocikliste.`

---

### `/[kategorija]` — Lista oglasa po kategoriji

Primer: `/motocikli`, `/kacige`, `/gume`

**Komponente:**

1. **Breadcrumb:** Početna > Motocikli
2. **Sidebar filteri** (desktop) / **Drawer filteri** (mobilni)
   - Zajednički filteri: Stanje, Cena (od-do), Grad
   - Filteri specifični za kategoriju (marka, tip, veličina...)
   - Dugme "Primeni filtere" i "Resetuj"
3. **Sorter:** Najnoviji | Najstarija | Cena rastuće | Cena opadajuće
4. **Grid oglasa** — kartice oglasa
5. **Paginacija**

**Podstranica marke:** `/[kategorija]/[marka]`
- Isto kao gore, ali filtrirano po marki
- Breadcrumb: Početna > Motocikli > Harley-Davidson

**SEO (kategorija):**
- Title: `Motocikli na prodaju | motooglasi.rs`
- Description: `Pogledaj {N} oglasa za motocikle. Kupuj i prodaj motocikle na motooglasi.rs`
- `generateStaticParams` za sve kategorije

**SEO (marka):**
- Title: `Harley-Davidson motocikli na prodaju | motooglasi.rs`
- Description: `{N} oglasa za Harley-Davidson motocikle na motooglasi.rs`
- `generateStaticParams` za sve kombinacije kategorija/marka

---

### `/oglas/[slug]` — Detaljna stranica oglasa

**Sekcije:**

1. **Galerija slika** — glavna slika + thumbnails, lightbox na klik
2. **Osnovne informacije**
   - Naslov, cena, stanje, grad, datum postavljanja
   - Broj pregleda
3. **Detalji oglasa** — sva JSONB polja prikazana čitljivo po kategoriji
4. **Opis** — slobodan tekst prodavca
5. **Sidebar — prodavac**
   - Avatar, ime, link na profil
   - Dugme "Pošalji poruku" (auth required)
   - Telefon (ako je korisnik uneo)
   - Firma: logo, naziv, radno vreme
6. **Slični oglasi** — iste kategorije/marke, max 4

**Akcije vlasnika oglasa:**
- Uredi oglas
- Označi kao prodato
- Obriši oglas
- Promovišite oglas (link na promociju)

**Prijavi oglas** (vidljivo svim korisnicima osim vlasnika):
- Link/dugme "Prijavi oglas" na dnu stranice
- Otvara modal/popup sa formom:
  - Razlog (radio buttons): Netačni podaci / Oglas je već prodat / Sumnja na prevaru / Više stvari na jednom oglasu / Ostalo
  - Email (obavezno)
  - Poruka (textarea, opciono)
  - Dugme "Pošalji prijavu"
- Admin dobija prijavu u `/admin/prijave` sa linkom do oglasa

**SEO:**
- Title: `{naziv oglasa} — {cena} {valuta} | motooglasi.rs`
- Description: Prvih 160 karaktera opisa
- OG Image: Prva slika oglasa
- Structured data (JSON-LD): `Product` schema

---

### `/postavi-oglas` — Forma za postavljanje oglasa
*Auth required*

**Koraci (wizard):**

**Korak 1 — Odabir kategorije**
- Grid sa ikonama kategorija

**Korak 2 — Osnovno**
- Stanje: Novo / Polovno sa garancijom / Polovno
- Cena (iznos + valuta + checkbox "Po dogovoru")
- Grad (automatski popunjen iz profila, može se promeniti)
- Opis (textarea)

**Korak 3 — Detalji**
- Polja specifična za odabranu kategoriju
- Dinamički renderovana forma na osnovu kategorije

**Korak 4 — Slike**
- Upload do 12 slika (drag & drop)
- Mogućnost preuređivanja redosleda
- Odabir naslovne slike

**Korak 5 — Pregled i objava**
- Prikaz kako će oglas izgledati
- Dugme "Objavi oglas"

---

### `/uredi-oglas/[id]` — Uređivanje oglasa
*Auth required, samo vlasnik*

- Isti wizard kao postavljanje oglasa, prepopulovan podacima
- Kategorija se ne može menjati

---

### `/profil/[username]` — Javni profil korisnika

**Za obične korisnike:**
- Avatar, ime, datum registracije, grad
- Lista aktivnih oglasa korisnika
- Dugme "Pošalji poruku"

**Za firme** (is_company = true):
- Firmeno zaglavlje: Logo, naziv firme, PIB
- Kontakt: telefoni, adresa, radno vreme, website
- Opis firme
- Lista svih aktivnih oglasa firme

---

### `/moj-nalog` — Upravljanje nalogom
*Auth required*

**Tab navigacija:**
- **Moji oglasi** — lista svih oglasa sa statusom, akcijama (uredi, obriši, promovišite)
- **Profil** — izmena ličnih podataka, lozinke, avatara
- **Firma** — unos/izmena firmenih podataka (vidljivo svima, ali menja samo korisnik)
- **Wallet** — stanje kredita, istorija transakcija, dugme "Uplati kredit"
- **Podešavanja** — notifikacije, brisanje naloga

---

### `/poruke` — Inbox
*Auth required*

- Leva kolona: lista razgovora (sa slikom oglasa, imenom korisnika, poslednjom porukom)
- Desna kolona: otvoreni razgovor sa istorijom poruka
- Input za slanje poruke
- Indikator nepročitanih poruka u headeru

---

### `/wallet` — Wallet i promocije
*Auth required*

- Prikaz trenutnog stanja kredita
- Istorija transakcija (tabela)
- Dugme "Uplati kredit" → forma za unos iznosa → plaćanje karticom
- Paketi promocija sa cenama

---

### `/adresar` i `/adresar/[slug]` — Moto Adresar

**Opis:** Interaktivna mapa sa servisima, prodavnicama i ostalim moto objektima u Srbiji. Samo admin dodaje unose, korisnici samo pretražuju. SPA iskustvo — sve se dešava na jednoj stranici bez reload-a, ali URL se menja po slug-u za SEO.

**URL struktura:**
- `/adresar` — početno stanje, svi markeri na mapi
- `/adresar/yamaha-doo-beograd` — fokus na konkretnu firmu, URL se menja bez reload-a

**Layout:**
- Leva strana: sidebar sa filterima i listom kartica
- Desna strana: interaktivna mapa (Leaflet.js — open source, besplatan)

**Ponašanje:**
- Klik na karticu u listi → URL se menja na `/adresar/[slug]` bez reload-a (shallow routing)
- Mapa se fokusira i zoom-uje na marker firme
- Kartica u listi se highlight-uje
- Klik na marker → isto kao klik na karticu
- Browser back/forward dugmad rade ispravno

**Sidebar:**
- Filter po tipu: Svi | Servis | Prodavnica | Škola vožnje | Rental | Oprema
- Filter po gradu (dropdown)
- Lista kartica: logo, naziv, tip, grad, telefon
- Aktivna kartica (odabrana) dobija narandžasti border

**Mapa:**
- Narandžasti markeri za promoted, sivi za obične
- Promoted markeri su veći i uvek iznad ostalih (z-index)
- Klik na marker → popup: logo, naziv, tip, adresa, telefon, website link
- Smooth zoom animacija pri fokusu

**SEO:**
- `generateStaticParams` za sve slugove
- `generateMetadata` po slug-u: unique title i description za svaku firmu
- Title: `{naziv firme} — {tip} u {grad} | motooglasi.rs`
- Description: adresa, telefon, opis firme

**Mobilni:**
- Tab navigacija: Mapa | Lista
- Mapa fullscreen, lista kao overlay odozdo

---

### `/registracija` i `/prijava`

**Registracija:**
- Samo email i lozinka
- Supabase šalje verification email
- Prikazuje se poruka "Proverite email i kliknite na link za potvrdu"

**Prijava:**
- Email + lozinka
- Link "Zaboravili ste lozinku?"
- Link na registraciju

**Zaboravljena lozinka:**
- Unos email-a → slanje reset linka

---

### `/onboarding` — Onboarding proces
*Obavezno nakon verifikacije emaila, pre bilo koje druge akcije*

Korisnik koji nije završio onboarding se uvek redirectuje ovde.
Status se prati kroz `onboarding_completed` boolean u `profiles` tabeli.

**Korak 1 — Tip naloga:**
- Dva velika dugmeta/kartice:
  - "Fizičko lice" — ikona osobe
  - "Firma / Pravno lice" — ikona firme

**Korak 2 — Osnovni podaci:**

Za fizičko lice:
- Ime i prezime (obavezno)
- Telefon (opciono)
- Grad (obavezno, dropdown sa popularnim gradovima na vrhu)
- Adresa (opciono)

Za firmu:
- Naziv firme (obavezno)
- PIB (obavezno)
- Ime kontakt osobe (obavezno)
- Telefon (obavezno)
- Grad (obavezno)
- Adresa (opciono)

**Dugme "Završi registraciju":**
- UPDATE profiles (podaci + onboarding_completed = true)
- Za firme: INSERT u company_profiles
- Redirect na homepage

**Middleware logika:**
- Svaki zaštićeni route proverava `onboarding_completed`
- Ako false → redirect na /onboarding
- Iznimke: /onboarding, /prijava, /registracija i sve javne stranice

---

### `/admin` — Admin panel
*Admin only*

**Navigacija:** Sidebar sa sekcijama

---

#### Dashboard
- Statistike: ukupno oglasa, novih danas, aktivnih korisnika, prihod ovog meseca
- Grafikon oglasa po kategoriji
- Poslednje prijave oglasa (shortcut)

---

#### Oglasi (`/admin/oglasi`)
Tabela: Oglas (naziv + kategorija + ID), Prodavac, Cena, Status, Pregledi, Datum

Filter tabs: Svi | Aktivni | Prodati | Pauzirani | Istekli | Nacrt

Akcije po oglasu:
- Otvori oglas (link, novi tab)
- Uredi oglas
- Promeni status: Aktivan / Pauziran / Odbijen / Obrisan
- Custom trajanje: admin može produžiti `expires_at` mimo globalnog limita
- Custom promocija: admin može ručno aktivirati promociju na željeni period
- Obriši oglas

---

#### Korisnici (`/admin/korisnici`)
Tabela: Avatar + Ime, Email, Tip (Fizičko/Firma), Status, Broj oglasa, Datum registracije

Akcije po korisniku:
- Pogledaj sve oglase korisnika (filter na `/admin/oglasi?user_id=X`)
- Uredi podatke korisnika (ime, telefon, grad, adresa)
- Promeni tip: Fizičko lice ↔ Firma
- Postavi custom limit oglasa (override globalnog)
- Promoviši u admina / Oduzmi admin prava
- Banuj / Odbanuj korisnika

---

#### Promocije i plaćanja (`/admin/promocije`)
Dva taba:

**Tab 1 — Plaćanja:**
Tabela: Oglas + korisnik, Iznos, Metoda (IPS QR / Uplatnica / Kartica), Referenca, Status, Datum

Filter tabs: Svi | Na čekanju | Završeni | Neuspešni

Akcije: Odobri / Odbij (za manuelne uplate)

**Tab 2 — Aktivne promocije:**
Tabela: Oglas, Korisnik, Tip promocije, Važi do

---

#### Prijave (`/admin/prijave`)
Tabela: Oglas (link), Email prijaljivača, Razlog, Poruka, Status, Datum

Filter tabs: Sve | Na čekanju | Pregledane | Rešene | Odbačene

Akcije:
- Otvori oglas (link)
- Promeni status prijave
- Dodaj admin napomenu

---

#### Šifarnici

**Gradovi** (`/admin/sifrarnici/gradovi`)
- Tabela: Naziv, Region, Popularan (toggle), Aktivan (toggle)
- Akcije: Dodaj grad, Uredi, Aktiviraj/Deaktiviraj, Označi kao popularan
- Popularni gradovi prikazuju se na vrhu dropdown liste

**Proizvođači** (`/admin/sifrarnici/proizvodjaci`)
- Filter po kategoriji
- Tabela: Naziv, Kategorija, Aktivan (toggle), Redosled
- Akcije: Dodaj, Uredi, Aktiviraj/Deaktiviraj

**Modeli** (`/admin/sifrarnici/modeli`) — samo za Motocikle
- Filter po proizvođaču
- Tabela: Naziv, Proizvođač, Aktivan (toggle)
- Akcije: Dodaj, Uredi, Aktiviraj/Deaktiviraj
- Veza: Proizvođač → Model (hierarchical)

**Paketi promocija** (`/admin/sifrarnici/promocije`)
- Tabela: Naziv, Tip, Trajanje, Cena, Aktivan
- Akcije: Dodaj, Uredi, Aktiviraj/Deaktiviraj

---

#### Podešavanja (`/admin/podesavanja`)
- Trajanje oglasa (dani)
- Trajanje featured promocije (dani)
- Limit oglasa po korisniku (default)
- Svaka vrednost ima polje za unos + dugme "Sačuvaj"

---

## Kartice oglasa `<ListingCard>`

Komponenta koja se koristi svuda:
- Naslovna slika
- Kategorija badge
- Naslov oglasa
- Cena (ili "Po dogovoru")
- Grad + datum
- "Istaknuto" badge ako je promovisan
- Stanje badge: Novo / Polovno sa garancijom / Polovno
