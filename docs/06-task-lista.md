# motooglasi.rs — Task Lista za Claude Code

## Kako koristiti ovaj fajl

Svaki task se radi zasebno u Claude Code. Pre svakog taska prilaži relevantne spec fajlove kao kontekst. Taskovi su poređani po zavisnosti — ne preskači redosled.

Kada završiš task, označi ga sa [x].

---

## FAZA 1 — Inicijalizacija projekta

### TASK 1.1 — Next.js projekat i konfiguracija
```
Kreiraj novi Next.js 14 projekat sa sledećim:
- App Router
- TypeScript
- Tailwind CSS
- ESLint
Instaliraj zavisnosti: @supabase/ssr, @supabase/supabase-js, next-intl, lucide-react, clsx
Podesi tailwind.config.js sa bojama iz 05-branding.md
Kreiraj .env.local.example sa potrebnim varijablama
```
- [ ] TASK 1.1

### TASK 1.2 — Supabase inicijalizacija i klijenti
```
Kreiraj Supabase klijente za Next.js 14 App Router:
- /lib/supabase/server.ts — server component klijent
- /lib/supabase/client.ts — browser klijent
- /lib/supabase/middleware.ts — middleware za sesije
Podesi middleware.ts u root-u projekta za auth session refresh
```
- [ ] TASK 1.2

### TASK 1.3 — Supabase migracije — baza podataka
```
Na osnovu 03-database-schema.md kreiraj SQL migracije:
Migracija 1: cities, categories, brands, models
Migracija 2: profiles trigger (kreira se automatski na auth.users insert)
Migracija 3: company_profiles, listings, listing_images
Migracija 4: conversations, messages
Migracija 5: wallets trigger, wallet_transactions, promotion_packages, listing_promotions
Migracija 6: reports, global_settings (sa inicijalnim vrednostima)
Migracija 7: Svi indeksi
Migracija 8: RLS politike za sve tabele
```
- [ ] TASK 1.3

### TASK 1.4 — Seed podaci
```
Kreiraj seed SQL fajlove:
- Gradovi Srbije (svi značajniji gradovi, popularni: Beograd, Novi Sad, Niš, Kragujevac, Subotica, Čačak, Zrenjanin, Pančevo, Kraljevo, Novi Pazar)
- Kategorije (8 kategorija iz spec-a)
- Proizvođači motocikala (Honda, Yamaha, Kawasaki, Suzuki, BMW, Ducati, KTM, Harley-Davidson, Royal Enfield, Triumph, Aprilia, Moto Guzzi, Husqvarna, Beta, Gas Gas, Zero, Energica, Can-Am, Aeon, Super Soco, itd.)
- Modeli za top 5 proizvođača
- Proizvođači za ostale kategorije (kacige: Arai, Shoei, AGV, HJC, Nolan... odeća: Alpinestars, Dainese, Rev'It... gume: Mitas, Michelin, Pirelli, Bridgestone, Dunlop, Continental...)
- Paketi promocija (Featured 7 dana, Featured 14 dana, Bump)
- Global settings
```
- [ ] TASK 1.4

### TASK 1.5 — i18n setup
```
Podesi next-intl:
- /messages/sr.json — srpski (sve labele)
- /i18n.ts i /i18n/request.ts konfiguracija
- Obavi wrapping u layout.tsx
Za sada samo srpski jezik, ali struktura mora podržati dodavanje novih locale-a
```
- [ ] TASK 1.5

---

## FAZA 2 — Layout i navigacija

### TASK 2.1 — Root layout i globalni stilovi
```
Kreiraj /app/layout.tsx:
- Inter font (Google Fonts)
- Tailwind base stilovi
- next-intl provider
- Supabase session provider
Globalni CSS varijable iz 05-branding.md
```
- [ ] TASK 2.1

### TASK 2.2 — Header komponenta
```
Kreiraj /components/layout/Header.tsx:
- Logo (svetla verzija)
- Navigacioni linkovi: Motocikli, El. Vozila, Kacige, Odeća, Obuća, Gume, Delovi, Oprema
- Dugme "Postavi oglas" (narandžasto)
- Ulogovan: Avatar dropdown (Moj nalog, Moji oglasi, Poruke + badge, Odjava)
- Nije ulogovan: Prijava, Registracija
- Mobilni: hamburger meni sa drawer navigacijom
- Aktivni link dobija narandžastu boju
```
- [ ] TASK 2.2

### TASK 2.3 — Footer komponenta
```
Kreiraj /components/layout/Footer.tsx:
- Logo
- Navigacioni linkovi (O nama, Kontakt, Uslovi, Privatnost)
- Kategorije kao linkovi
- Copyright
```
- [ ] TASK 2.3

---

## FAZA 3 — Autentifikacija

### TASK 3.1 — Registracija i verifikacija emaila
```
Kreiraj /app/(auth)/registracija/page.tsx:
- Forma: samo email i lozinka
- Supabase Auth signUp sa emailRedirectTo: /onboarding
- Nakon submita prikaži poruku "Proverite email i kliknite na link za potvrdu"
- Link na /prijava

U Supabase dashboard uključiti: Authentication → Email → Enable email confirmations
```
- [ ] TASK 3.1

### TASK 3.2 — Prijava i reset lozinke
```
Kreiraj /app/(auth)/prijava/page.tsx:
- Email + lozinka forma
- Supabase Auth signInWithPassword
- Ako onboarding_completed = false → redirect na /onboarding
- Ako onboarding_completed = true → redirect na /moj-nalog
- Link "Zaboravili ste lozinku?"
- Link na /registracija

Kreiraj /app/(auth)/zaboravljena-lozinka/page.tsx:
- Email forma → Supabase resetPasswordForEmail
- Potvrda da je email poslat

Kreiraj /app/(auth)/nova-lozinka/page.tsx:
- Nova lozinka + potvrda → Supabase updateUser
- Redirect na /prijava
```
- [ ] TASK 3.2

### TASK 3.3 — Onboarding
```
Kreiraj /app/onboarding/page.tsx:
- Korak 1: Odabir tipa — Fizičko lice ili Firma (dva velika dugmeta/kartice)
- Korak 2 za fizičko lice: ime i prezime, telefon (opciono), grad (dropdown), adresa (opciono)
- Korak 2 za firmu: naziv firme, PIB, ime kontakt osobe, telefon, grad, adresa (opciono)
- Submit → UPDATE profiles (podaci + onboarding_completed = true)
- Za firme: INSERT u company_profiles
- Redirect na homepage

Ažuriraj middleware.ts:
- Zaštićeni routevi proveravaju onboarding_completed
- Ako false → redirect na /onboarding
- Iznimke: /onboarding, /prijava, /registracija, sve javne stranice
```
- [ ] TASK 3.3

---

## FAZA 4 — ListingCard i liste oglasa

### TASK 4.1 — ListingCard komponenta
```
Kreiraj /components/listings/ListingCard.tsx:
- Naslovna slika (next/image, optimizovana)
- Badge kategorije
- Naslov
- Cena (ili "Po dogovoru") sa valutom
- Grad + datum
- Badge stanja: Novo / Polovno sa garancijom / Polovno
- Badge "Istaknuto" (narandžasto) ako je promovisan
- Hover efekat (blagi lift + senka)
- Link na /oglas/[slug]
```
- [ ] TASK 4.1

### TASK 4.2 — Homepage
```
Kreiraj /app/page.tsx sa sekcijama:

1. Hero pretraga (mobile.de stil):
   - Tekstualno polje za pretragu (ne menja URL)
   - Tab ikonice kategorija (levo)
   - Dropdowni: Marka, Model (zavisi od marke), Cena do, Grad
   - Dodatni filteri po kategoriji (Godište, Kubikaža... za motocikle)
   - Dugme "Pretraži N oglasa" sa live count (debounced)
   - "Više filtera" i "Resetuj"
   - URL logika: kategorija menja URL, ostalo ne

2. Istaknuti oglasi (ako postoje):
   - Grid ListingCard komponenti
   - Max 8, sortirano po promoted_until DESC

3. Najnoviji oglasi:
   - Grid ListingCard komponenti
   - "Učitaj više" dugme (infinite scroll ili paginacija)

SEO meta tagove iz 02-seo-url-struktura.md
```
- [ ] TASK 4.2

### TASK 4.3 — Kategorijska stranica i pretraga
```
Kreiraj /app/[kategorija]/page.tsx:
- generateStaticParams za sve kategorije
- generateMetadata za SEO
- Breadcrumb: Početna > Kategorija
- Sidebar filteri (desktop) / Drawer (mobilni):
  - Stanje, Cena od-do, Grad
  - Filteri specifični za kategoriju
  - Primeni / Resetuj
- Sorter dropdown
- Grid ListingCard
- Paginacija
- Filteri menjaju state, NE URL (osim kategorije i marke)

Kreiraj /app/[kategorija]/[marka]/page.tsx:
- generateStaticParams za sve kombinacije
- generateMetadata za SEO
- Isto kao kategorijska, ali filtrirano po marki
- Breadcrumb: Početna > Kategorija > Marka
```
- [ ] TASK 4.3

---

## FAZA 5 — Detaljna stranica oglasa

### TASK 5.1 — Stranica oglasa
```
Kreiraj /app/oglas/[slug]/page.tsx:
- generateMetadata (title, description, OG image)
- JSON-LD Product schema
- Galerija slika sa lightbox-om
- Naslov, cena, stanje, grad, datum, broj pregleda
- Detalji: renderovanje JSONB atributa čitljivo po kategoriji
- Opis
- Sidebar prodavac: avatar, ime, link na profil, telefon, dugme "Pošalji poruku"
- Za firme: logo, naziv, radno vreme
- Slični oglasi (iste kategorije, max 4)
- Akcije vlasnika: Uredi, Prodato, Obriši, Promoviši
- "Prijavi oglas" link + modal forma
- Inkrement views_count (server action)
```
- [ ] TASK 5.1

### TASK 5.2 — Modal za prijavu oglasa
```
Kreiraj /components/listings/ReportModal.tsx:
- Radio: Netačni podaci / Prodato / Prevara / Duplikat / Ostalo
- Email input
- Textarea poruka (opciono)
- Submit → INSERT u reports tabelu
- Potvrda uspešnog slanja
```
- [ ] TASK 5.2

---

## FAZA 6 — Postavljanje i uređivanje oglasa

### TASK 6.1 — Wizard forma — koraci 1 i 2
```
Kreiraj /app/postavi-oglas/page.tsx (auth required):
Korak 1 — Odabir kategorije:
- Grid sa ikonama i nazivima kategorija
- Klik selektuje kategoriju i ide na korak 2

Korak 2 — Osnovno:
- Stanje: Novo / Polovno sa garancijom / Polovno (radio)
- Cena: iznos input + valuta select + "Po dogovoru" checkbox
  - Motocikli i EV: samo EUR
  - Ostalo: EUR ili RSD
- Grad (dropdown, prepopulovan iz profila)
- Opis (textarea)
```
- [ ] TASK 6.1

### TASK 6.2 — Wizard forma — korak 3 (detalji po kategoriji)
```
Dinamičke forme za svaku kategoriju (na osnovu 03-database-schema.md):

- MotoForm: marka (dropdown), model (dropdown zavisi od marke), godište, tip motora, snaga, kubikaža, kilometraža, menjač, registracija do / nije registrovan, boja, dodatna oprema (checkboxevi)
- EVForm: podkategorija (5 opcija), marka (dropdown za motore / input za ostalo), model, godište, baterija, domet, punjenje, punjač, max brzina, snaga, garancija baterije, ciklusi (opciono)
- KacigaForm: marka, model (opciono), tip, veličina
- OdecaForm: tip, proizvođač, veličina, pol, materijal
- ObuцaForm: tip, proizvođač, veličina, pol
- GumaForm: proizvođač, širina, visina, prečnik, pozicija
- DeloviForm: kompatibilna marka (dropdown)
- OpremaForm: tip opreme (dropdown)
```
- [ ] TASK 6.2

### TASK 6.3 — Wizard forma — koraci 4 i 5
```
Korak 4 — Upload slika:
- Drag & drop zona
- Preview uploadovanih slika
- Preuređivanje redosleda (drag)
- Označi naslovnu sliku
- Max 12 slika, validacija tipa i veličine
- Upload u Supabase Storage

Korak 5 — Pregled i objava:
- Read-only preview oglasa
- Dugme "Objavi oglas" → INSERT u listings + listing_images
- Redirect na /oglas/[slug]
```
- [ ] TASK 6.3

### TASK 6.4 — Uređivanje oglasa
```
Kreiraj /app/uredi-oglas/[id]/page.tsx (auth required, samo vlasnik):
- Isti wizard kao postavljanje, prepopulovan podacima
- Kategorija se ne može menjati
- UPDATE listings + sinhronizacija listing_images
```
- [ ] TASK 6.4

---

## FAZA 7 — Korisnički nalog

### TASK 7.1 — Moj nalog — Moji oglasi
```
Kreiraj /app/moj-nalog/page.tsx (auth required):
Tab navigacija: Moji oglasi | Profil | Firma | Wallet | Podešavanja

Tab Moji oglasi:
- Filter tabs: Svi | Aktivni | Pauzirani | Prodati | Istekli
- Tabela: slika, naziv, kategorija, cena, status, pregledi, datum
- Akcije: Uredi, Promeni status, Promoviši, Obriši
```
- [ ] TASK 7.1

### TASK 7.2 — Moj nalog — Profil i firma
```
Tab Profil:
- Forma: ime, telefon, grad, adresa
- Upload avatara (Supabase Storage)
- Promena lozinke
- Sačuvaj izmene

Tab Firma:
- Toggle "Ja sam firma" (menja is_company)
- Forma: naziv firme, PIB, logo upload, telefoni, adresa, grad, radno vreme, website, opis
- Samo vidljivo ako is_company = true
```
- [ ] TASK 7.2

### TASK 7.3 — Wallet
```
Tab Wallet:
- Prikaz trenutnog stanja
- Istorija transakcija (tabela: opis, iznos, datum, tip)
- Dugme "Uplati kredit" → forma za iznos → integracija sa platnim sistemom (placeholder za fazu 2)

Kreiraj /app/wallet/page.tsx kao zasebnu stranicu:
- Paketi promocija sa cenama i opisima
- "Kupi" dugme oduzima kredit iz walleta i aktivira promociju
```
- [ ] TASK 7.3

### TASK 7.4 — Javni profil korisnika
```
Kreiraj /app/profil/[username]/page.tsx:

Fizičko lice:
- Avatar, ime, grad, datum registracije
- Lista aktivnih oglasa

Firma (is_company = true):
- Firmeno zaglavlje: logo, naziv, PIB
- Kontakt: telefoni, adresa, radno vreme, website
- Opis firme
- Lista svih aktivnih oglasa
```
- [ ] TASK 7.4

---

## FAZA 8 — Poruke

### TASK 8.1 — Inbox
```
Kreiraj /app/poruke/page.tsx (auth required):
- Leva kolona: lista razgovora
  - Slika oglasa, naziv oglasa
  - Ime sagovornika
  - Poslednja poruka (skraćena)
  - Vreme
  - Badge nepročitanih poruka
- Desna kolona: otvoreni razgovor
  - Istorija poruka (chat bubble stil)
  - Input + dugme Pošalji
  - Realtime ažuriranje (Supabase Realtime)
- Badge nepročitanih u Header komponenti
```
- [ ] TASK 8.1

### TASK 8.2 — Slanje poruke sa stranice oglasa
```
"Pošalji poruku" dugme na /oglas/[slug]:
- Ako korisnik nije ulogovan: redirect na /prijava
- Ako postoji razgovor za ovaj oglas: otvori ga u /poruke
- Ako ne postoji: kreiraj novi conversation, INSERT prvu poruku, redirect na /poruke
```
- [ ] TASK 8.2

---

## FAZA 9 — Admin panel

### TASK 9.1 — Admin layout i dashboard
```
Kreiraj /app/admin/layout.tsx:
- Provera is_admin, redirect ako nije admin
- Sidebar navigacija: Dashboard, Oglasi, Korisnici, Promocije, Prijave, Šifarnici, Podešavanja

Kreiraj /app/admin/page.tsx (Dashboard):
- Statistike kartice: ukupno oglasa, novih danas, korisnika, prihod meseca
- Tabela poslednjih 5 prijava sa linkom
```
- [ ] TASK 9.1

### TASK 9.2 — Admin oglasi
```
Kreiraj /app/admin/oglasi/page.tsx:
- Filter tabs: Svi | Aktivni | Prodati | Pauzirani | Istekli | Nacrt
- Tabela: naziv+kategorija, prodavac (link), cena, status dropdown, pregledi, datum, akcije
- Akcije: otvori oglas, uredi, promeni status, custom trajanje, custom promocija, obriši
- Pretraga po naslovu
```
- [ ] TASK 9.2

### TASK 9.3 — Admin korisnici
```
Kreiraj /app/admin/korisnici/page.tsx:
- Tabela: avatar+ime, email, tip, status, broj oglasa, datum
- Akcije: uredi podatke, promeni tip, custom limit, admin/nije admin, ban/unban
- Klik "N oglasa" → filter na /admin/oglasi?user_id=X
- Edit modal: sve polje profila
```
- [ ] TASK 9.3

### TASK 9.4 — Admin promocije i plaćanja
```
Kreiraj /app/admin/promocije/page.tsx:
Dva taba:

Tab Plaćanja:
- Filter tabs: Svi | Na čekanju | Završeni | Neuspešni
- Tabela: oglas+korisnik, iznos, metoda, referenca, status, datum
- Akcije za "Na čekanju": Odobri / Odbij

Tab Aktivne promocije:
- Tabela: oglas, korisnik, tip, važi do
```
- [ ] TASK 9.4

### TASK 9.5 — Admin prijave
```
Kreiraj /app/admin/prijave/page.tsx:
- Filter tabs: Sve | Na čekanju | Pregledane | Rešene | Odbačene
- Tabela: oglas (link), email, razlog, poruka, status, datum
- Akcije: promeni status, dodaj napomenu, otvori oglas
```
- [ ] TASK 9.5

### TASK 9.6 — Admin šifarnici
```
Kreiraj CRUD stranice za šifarnik:

/admin/sifrarnici/gradovi:
- Tabela sa toggle kolonama: Popularan, Aktivan
- Dodaj/Uredi modal

/admin/sifrarnici/proizvodjaci:
- Filter po kategoriji
- Tabela sa toggle: Aktivan
- Dodaj/Uredi modal (naziv, kategorija, redosled)

/admin/sifrarnici/modeli:
- Filter po proizvođaču (samo motocikli)
- Tabela sa toggle: Aktivan
- Dodaj/Uredi modal (naziv, proizvođač)

/admin/sifrarnici/promocije:
- Tabela paketa sa toggle: Aktivan
- Dodaj/Uredi modal
```
- [ ] TASK 9.6

### TASK 9.7 — Admin podešavanja
```
Kreiraj /app/admin/podesavanja/page.tsx:
- Forma sa vrednostima iz global_settings tabele
- Trajanje oglasa, trajanje promo, limit oglasa
- Sačuvaj → UPDATE global_settings
```
- [ ] TASK 9.7

---

## FAZA 10 — SEO i tehničke optimizacije

### TASK 10.1 — Sitemap i robots.txt
```
Kreiraj /app/sitemap.ts:
- Statičke stranice (homepage, kategorije)
- Sve kategorija/marka kombinacije (generateStaticParams podaci)
- Svi aktivni oglasi (/oglas/[slug])

Kreiraj /app/robots.ts:
- Allow: sve javne stranice
- Disallow: /admin, /moj-nalog, /poruke, /wallet
```
- [ ] TASK 10.1

### TASK 10.2 — Structured data i OG tagovi
```
Dodaj JSON-LD na stranicu oglasa (Product schema)
Dodaj OG tagove na sve ključne stranice
Proveri da generateMetadata radi ispravno za sve dinamičke stranice
```
- [ ] TASK 10.2

### TASK 10.3 — Performanse
```
- Optimizovati sve next/image pozive (sizes, priority za hero slike)
- Lazy loading za liste oglasa
- Supabase query optimizacije (select samo potrebnih kolona)
- Loading skeleton komponente za sve liste
- Error boundary komponente
```
- [ ] TASK 10.3

---

## FAZA 11 — Platni sistem (faza 2)

### TASK 11.1 — IPS QR i uplatnica integracija
```
Integracija NBS IPS QR plaćanja:
- Generisanje IPS QR koda za uplatu
- Generisanje uplatnice PDF-a
- Webhook za potvrdu plaćanja
- UPDATE wallet_transactions status
```
- [ ] TASK 11.1

### TASK 11.2 — Kartično plaćanje
```
Integracija kartičnog procesora (placeholder, zavisi od odabranog procesora)
- Checkout forma
- Webhook za potvrdu
- UPDATE wallet balance
```
- [ ] TASK 11.2

---

## FAZA 12 — Moto Adresar

### TASK 12.1 — Baza i admin
```
Kreiraj migraciju za directory_listings tabelu (03-database-schema.md).
Kreiraj /app/admin/adresar/page.tsx:
- Tabela svih unosa: naziv, tip, grad, promoted (toggle), aktivan (toggle)
- Dodaj/Uredi modal: naziv, tip (dropdown), adresa, grad, koordinate (lat/lng),
  telefon, website, opis, logo upload
- Toggle promoted i active
```
- [ ] TASK 12.1

### TASK 12.2 — Frontend mapa
```
Instaliraj: leaflet, react-leaflet, @types/leaflet

Kreiraj /app/adresar/page.tsx:
- Leaflet mapa (dynamic import, SSR disabled)
- Narandžasti markeri za promoted, sivi za obične
- Popup na marker: logo, naziv, tip, adresa, telefon, website
- Sidebar: filter po tipu i gradu, lista rezultata
- Klik na sidebar item → focus na marker
- Mobilni: tab navigacija Mapa/Lista
- generateMetadata za SEO
```
- [ ] TASK 12.2

---

## Redosled po danima (predlog)

| Dan | Taskovi |
|-----|---------|
| Dan 1 | 1.1, 1.2, 1.3, 1.4, 1.5 |
| Dan 2 | 2.1, 2.2, 2.3, 3.1, 3.2 |
| Dan 3 | 4.1, 4.2, 4.3 |
| Dan 4 | 5.1, 5.2, 6.1, 6.2, 6.3 |
| Dan 5 | 6.4, 7.1, 7.2, 7.3, 7.4 |
| Dan 6 | 8.1, 8.2, 9.1, 9.2 |
| Dan 7 | 9.3, 9.4, 9.5, 9.6, 9.7 |
| Dan 8 | 10.1, 10.2, 10.3 |
| Faza 2 | 11.1, 11.2 |

---

## Napomene za rad u Claude Code

1. **Uvek prilaži relevantne spec fajlove** kao kontekst pre svakog taska
2. **Jedan task = jedan razgovor** — ne miksuj taskove
3. **Komituj nakon svakog taska** — git commit pre nego što kreneš na sledeći
4. **Testiraj lokalno** pre nego što ideš dalje — svaki task treba da radi pre sledećeg
5. **TypeScript types** — traži od Claude Code da generiše tipove za sve Supabase tabele (supabase gen types)
