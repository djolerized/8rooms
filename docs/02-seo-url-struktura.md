# motooglasi.rs — SEO i URL Struktura

## Osnovno načelo

URL struktura je dizajnirana tako da:
- Omogući rangiranje kategorijskih i brendovskih stranica
- **Spreči** indeksiranje stranica sa ključnim rečima u URL-u
- Drži broj indeksiranih URL-ova pod kontrolom
- Bude pogodna za analitičke alate (konačan broj stranica)

---

## URL logika po tipu pretrage

### 1. Pretraga odabirom kategorije

Kada korisnik odabere kategoriju, URL se menja i sadržaj se dinamički učitava.

| Kategorija | URL |
|-----------|-----|
| Motocikli | `https://motooglasi.rs/motocikli` |
| Gume | `https://motooglasi.rs/gume` |
| Kacige | `https://motooglasi.rs/kacige` |
| Odela | `https://motooglasi.rs/odela` |
| Oprema | `https://motooglasi.rs/oprema` |
| Delovi | `https://motooglasi.rs/delovi` |

**SEO:** Svaka kategorijska stranica ima jedinstvene meta tagove (title, description) sa relevantnim ključnim rečima za tu kategoriju.

---

### 2. Pretraga odabirom marke / proizvođača (potkategorija)

Kada korisnik odabere marku unutar kategorije, URL se menja na `/kategorija/marka`.

| Primer | URL |
|--------|-----|
| Harley-Davidson motocikli | `https://motooglasi.rs/motocikli/harley-davidson` |
| Mitas gume | `https://motooglasi.rs/gume/mitas` |
| Arai kacige | `https://motooglasi.rs/kacige/arai` |
| Alpinestars odela | `https://motooglasi.rs/odela/alpinestars` |

**SEO:** Svaka marka/kategorija kombinacija ima jedinstvene meta tagove.

**Napomena za Opremu i Delove:** Ove kategorije nemaju fiksnu listu proizvođača. Za njih se URL **ne menja** pri filtriranju — sadržaj se menja dinamički bez promene URL-a.

---

### 2b. Kvadovi — posebna URL logika

Kvadovi imaju dva nivoa potkategorija: **tip vozila** i **marka**. Oba dele isti URL pattern `/kvadovi/[slug]`, ali se razlikuju u routing logici.

**Tipovi (statički slugovi):**

| Tip | URL |
|-----|-----|
| Sportski kvadovi | `https://motooglasi.rs/kvadovi/sportski` |
| Radni kvadovi | `https://motooglasi.rs/kvadovi/radni` |
| Dečiji kvadovi | `https://motooglasi.rs/kvadovi/deciji` |
| Električni kvadovi | `https://motooglasi.rs/kvadovi/elektricni` |

**Marke:**

| Primer | URL |
|--------|-----|
| Yamaha kvadovi | `https://motooglasi.rs/kvadovi/yamaha` |
| Can-Am kvadovi | `https://motooglasi.rs/kvadovi/can-am` |

**Routing logika:** `generateStaticParams` generiše i tipove i marke. Server-side lookup određuje da li je slug tip ili marka — na osnovu toga se primenjuje odgovarajući filter i SEO meta tag.

**SEO (tip):**
```
Title: Sportski kvadovi na prodaju | motooglasi.rs
Description: {N} oglasa za sportske kvadove. Kupuj i prodaj kvadove na motooglasi.rs
```

**SEO (marka):**
```
Title: Yamaha kvadovi na prodaju | motooglasi.rs
Description: {N} oglasa za Yamaha kvadove na motooglasi.rs
```

**Električni kvadovi — cross-category:**
- `/kvadovi/elektricni` prikazuje oglase iz kategorije Kvadovi sa `quad_type = elektricni` **i** oglase iz Električna vozila sa `ev_subcategory = elektricni-kvad`
- `/elektricna-vozila` takođe prikazuje električne kvadove iz obe kategorije
- Sitemap uključuje `/kvadovi/elektricni` kao poseban URL

---

### 3. Pretraga ključnim rečima na naslovnoj stranici

URL se **ne menja**. Pretraga se obavlja na klijentskoj strani ili kroz API bez query parametara u URL-u.

```
Pre:  https://motooglasi.rs
Posle: https://motooglasi.rs   ← URL ostaje isti
```

**Razlog:** Sprečava indeksiranje beskonačnog broja URL-ova sa kombinacijama ključnih reči.

---

### 4. Pretraga ključnim rečima na stranici kategorije

URL se **ne menja**. Korisnik ostaje na kategorijskoj stranici, rezultati se filtriraju dinamički.

```
Pre:  https://motooglasi.rs/motocikli
Posle: https://motooglasi.rs/motocikli   ← URL ostaje isti
```

**Razlog:** Isti kao gore — čuva čistoću indeksiranih URL-ova.

---

## Praćenje pretrage (Analytics)

- **Ne koristiti** query parametre za pretragu u URL-u (npr. `?q=bmw+r12`)
- Pretragu pratiti kroz **custom events** u Google Analytics / Plausible
- Na taj način analitika pokazuje koje ključne reči korisnici traže bez zagađivanja indeksa

---

## Meta tagovi — strategija

### Statičke stranice
Ručno definisani meta tagovi.

### Kategorijske stranice (`/motocikli`, `/gume`...)
```
Title: Motocikli na prodaju | motooglasi.rs
Description: Pogledaj {broj} oglasa za motocikle. Kupuj i prodaj motocikle na najvećem srpskom moto oglasniku.
```

### Stranice marka/kategorija (`/motocikli/harley-davidson`)
```
Title: Harley-Davidson motocikli na prodaju | motooglasi.rs
Description: {broj} oglasa za Harley-Davidson motocikle. Pronađi polovne i nove Harley modele na motooglasi.rs
```

### Stranica pojedinog oglasa (`/oglas/[slug]`)
```
Title: {naziv oglasa} — {cena} | motooglasi.rs
Description: {prva 2 reda opisa oglasa}
OG Image: prva slika iz oglasa
```

---

## Next.js 14 implementacija

- Kategorijske stranice su **statički generisane** (`generateStaticParams`) — brze i crawlable
- Marka/kategorija stranice su takođe **statički generisane**
- Pretraga ključnim rečima koristi **client-side state** ili `useRouter` bez promene URL-a
- `generateMetadata` funkcija za dinamičke meta tagove po stranici
- `sitemap.xml` automatski generiše sve kategorijske i marka/kategorija URL-ove
- `robots.txt` blokira potencijalne filter URL-ove ako postoje

