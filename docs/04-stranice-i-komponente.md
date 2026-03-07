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
- Navigacioni linkovi po kategorijama: Motocikli | El. Vozila | Kacige | Odeća | Obuća | Gume | Delovi | Oprema | Kvadovi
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

**Kvadovi — posebna routing logika:**

`/kvadovi/[slug]` koristi isti page komponenti ali sa dva tipa potkategorije:

| slug | Tip | Filter |
|------|-----|--------|
| `sportski` | Tip kvadova | `quad_type = 'sportski'` |
| `radni` | Tip kvadova | `quad_type = 'radni'` |
| `deciji` | Tip kvadova | `quad_type = 'deciji'` |
| `elektricni` | Tip kvadova | cross-category query (vidi 03-database-schema.md) |
| `yamaha` | Marka | `brand.slug = 'yamaha'` |
| `can-am` | Marka | `brand.slug = 'can-am'` |

`generateStaticParams` generiše sve slugove: statički tipovi (`sportski`, `radni`, `deciji`, `elektricni`) + sve aktivne marke iz `brands` tabele za `category_id = 9`.

Server-side: lookup da li je slug u listi tipova ili u listi marki, pa primeni odgovarajući query i SEO meta tag.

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

Forme po kategoriji:
- **MotoForm**: marka (dropdown), model (dropdown zavisi od marke), godište, tip motocikla, snaga kW, kubikaža, kilometraža, menjač, registracija do / nije registrovan, boja, dodatna oprema
- **EVForm**: podkategorija (5 opcija), marka (dropdown za motore / input za ostalo), model, godište, baterija kWh, domet km, vreme punjenja, tip punjača, max brzina, snaga kW, garancija baterije, ciklusi (opciono). Za `elektricni-kvad`: napomena *"Oglas će biti vidljiv i u kategoriji Kvadovi"*
- **KacigaForm**: marka, model (opciono), tip, veličina
- **OdecaForm**: tip, marka, veličina, pol, materijal
- **ObuсaForm**: tip, marka, veličina, pol
- **GumaForm**: marka, širina, visina, prečnik, pozicija
- **DeloviForm**: kompatibilna marka (dropdown)
- **OpremaForm**: tip opreme (dropdown)
- **KvadForm**: marka (dropdown), model (opciono), godište, tip (radio: Sportski / Radni / Dečiji / Električni), kubikaža, snaga kW, pogon (2WD / 4WD / UTV), boja, registracija do / nije registrovan. Ako je tip **Električni**: prikazuju se EV polja (kapacitet baterije kWh, domet km, vreme punjenja, tip punjača) i napomena: *"Oglas će biti vidljiv i u kategoriji Električna vozila"*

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

### `/registracija` i `/prijava`

**Registracija:**
- Email, lozinka, potvrda lozinke
- Ime i prezime
- Telefon (opciono)
- Grad (obavezno, dropdown)
- Adresa (opciono)
- Checkbox: Firma (otvara dodatna polja: naziv firme, PIB)
- Checkbox: Prihvatam uslove korišćenja

**Prijava:**
- Email + lozinka
- Link "Zaboravili ste lozinku?"
- Link na registraciju

**Zaboravljena lozinka:**
- Unos email-a → slanje reset linka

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
