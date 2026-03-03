# motooglasi.rs — Dizajn Direkcija (Visual Refresh)

## Filozofija

Cilj je minimalistički, vazdušast dizajn u stilu Airbnb/Booking.com — čist, profesionalan, sa fokusom na sadržaj. Manje dekoracije, više prostora. Korisnik odmah vidi oglase, ne dizajn.

Zadržavamo: narandžastu boju (#E86517), logo, navigaciju sa kategorijama, footer strukturu.

---

## Boje

Primarna paleta ostaje ista, ali se menja kako se koristi:

```css
--color-primary:        #E86517;   /* Samo za CTA dugmad, aktivne elemente, badges */
--color-bg:             #FFFFFF;   /* Osnovna pozadina — čista bela */
--color-bg-subtle:      #F7F7F7;   /* Suptilna pozadina za sekcije, input polja */
--color-border:         #EBEBEB;   /* Ivice kartica, separatori */
--color-text-primary:   #1A1A1A;   /* Naslovi, cene */
--color-text-secondary: #717171;   /* Sekundarni tekst, grad, datum */
--color-text-link:      #E86517;   /* Linkovi, hover stanja */
```

**Ključna promena:** Narandžasta se koristi štedljivo — samo tamo gde treba da privuče pažnju. Ostatak je crno-beli sa sivim nijansama.

---

## Tipografija

Font ostaje **Inter**, ali sa drugačijim hijerarhijama:

| Element | Veličina | Težina | Boja |
|---------|----------|--------|------|
| H1 (hero) | 2.5rem | 600 | #1A1A1A |
| H2 (sekcije) | 1.5rem | 600 | #1A1A1A |
| Naslov kartice | 0.9375rem | 500 | #1A1A1A |
| Cena | 1rem | 600 | #1A1A1A |
| Sekundarni tekst | 0.875rem | 400 | #717171 |

**Ključna promena:** Manji font-size na karticama, više prostora između elemenata.

---

## ListingCard — nova specifikacija

Airbnb stil kartice:

```
┌─────────────────────────────┐
│                             │
│         SLIKA               │  ← aspect-ratio: 4/3, rounded-xl, bez senke
│       (hover zoom)          │  ← blagi zoom na hover (scale 1.02)
│                             │
├─────────────────────────────┤
│ Kategorija badge (mali)     │  ← samo tekst, narandžasto, font-size 11px
│                             │
│ Naslov oglasa               │  ← 15px, font-weight 500, max 2 reda
│ Grad · Datum                │  ← 13px, #717171, na istoj liniji
│                             │
│ €4,234                      │  ← 15px, bold, #1A1A1A
└─────────────────────────────┘
```

**Šta se menja:**
- Bez box-shadow — kartica nema senku, granica je samo hover stanje
- Slika zauzima 60% kartice
- Hover: samo slika dobija blagi zoom, bez lift efekta kartice
- Badge stanja (Novo/Polovno) je mali pill u gornjem levom uglu slike
- "Istaknuto" badge je u gornjem desnom uglu slike, narandžast
- Cena je pri dnu, odmah ispod naziva, nema posebnog stajlinga

---

## Hero sekcija — Homepage

Zadržavamo mobile.de stil pretrage sa filterima, ali vizuelno osvežen — čista bela pozadina, više prostora, čistiji inputi.

```
┌─────────────────────────────────────────────────┐
│                                                 │
│       Pronađi savršen motor                     │  ← H1, centered, 40px
│    Kupuj i prodaj motocikle u Srbiji             │  ← subtitle, #717171
│                                                 │
│  ┌──────────────────────────────────────────┐   │
│  │  🔍  Pretraži po ključnoj reči...        │   │  ← search bar, rounded-xl
│  └──────────────────────────────────────────┘   │
│                                                 │
│  ┌────────────────────────────────────────────┐ │
│  │ [Moto][Kacige][Gume][Odeća][Obuća]...     │ │  ← tab kategorije
│  │ ─────────────────────────────────────────  │ │
│  │ Marka ▾   Model ▾   Cena do ▾   Grad ▾    │ │  ← filteri u redu
│  │                                            │ │
│  │ God. od ▾  Kubikaža ▾  Km do ▾            │ │  ← dodatni filteri (motocikli)
│  │                                            │ │
│  │              [Pretraži 24 oglasa]          │ │  ← CTA dugme, narandžasto pill
│  │                        Više filtera | Reset│ │
│  └────────────────────────────────────────────┘ │
│                                                 │
└─────────────────────────────────────────────────┘
```

**Detalji:**
- Bela pozadina, bez hero slike
- Filter box: bela pozadina, border 1px solid #EBEBEB, rounded-2xl, senka: shadow-md
- Tab kategorije: pill buttoni, aktivna narandžasta, neaktivne outlined sive
- Dropdown filteri: border #EBEBEB, rounded-lg, visina 44px
- "Pretraži N oglasa" dugme: puno širine, rounded-full, narandžasto
- Padding hero sekcije: 64px top/bottom desktop, 40px mobilni

---

## Header

```
Logo          Motocikli  Kacige  Gume  ...  Adresar     [Postavi oglas]  [Avatar]
```

**Izmene:**
- Bela pozadina, border-bottom: 1px solid #EBEBEB
- Navigacioni linkovi: #1A1A1A, hover: #E86517, font-weight 500, font-size 14px
- "Postavi oglas" dugme: narandžasto, rounded-full (pill oblik), padding: 12px 20px
- Bez senke na headeru
- Sticky header sa backdrop-blur na scroll

---

## Dugmad

```
Primary:   bg-[#E86517] text-white rounded-full px-5 py-3 font-medium
           hover: bg-[#C4530E]

Secondary: border border-[#EBEBEB] text-[#1A1A1A] rounded-full px-5 py-3
           hover: border-[#1A1A1A]

Ghost:     text-[#717171] hover:text-[#1A1A1A] underline
```

**Ključna promena:** Sva dugmad su **rounded-full** (pill oblik) umesto rounded-xl.

---

## Forme i input polja

```css
input, select, textarea {
  border: 1px solid #EBEBEB;
  border-radius: 8px;
  padding: 12px 16px;
  font-size: 14px;
  background: #FFFFFF;
}

input:focus {
  border-color: #1A1A1A;
  outline: none;
  box-shadow: none;  /* bez plave senke */
}
```

---

## Razmaci i grid

- **Container max-width:** 1280px, padding: 0 24px
- **Grid oglasa:** 4 kolone desktop, 2 tablet, 1 mobilni
- **Gap između kartica:** 24px desktop, 16px mobilni
- **Sekcija padding:** 48px top/bottom
- **Više whitespace** — ne trpati sadržaj

---

## Stranica oglasa

**Galerija:**
- Velika slika levo (60% širine), grid thumbnaila desno (2x2)
- rounded-xl na svim slikama
- Bez border, bez senke

**Info panel (desno):**
- Sticky sidebar
- Cena: 28px, bold
- Dugme "Pošalji poruku": puno širine, pill, narandžasto
- Prodavac: avatar + ime, bez posebnog box stajlinga
- Tanka border-top linija između sekcija

---

## Badges i tagovi

```
Stanje - Novo:                  bg-white border border-green-500 text-green-600 text-xs
Stanje - Polovno sa garancijom: bg-white border border-yellow-500 text-yellow-600 text-xs
Stanje - Polovno:               bg-white border border-gray-300 text-gray-500 text-xs

Istaknuto:                      bg-[#E86517] text-white text-xs rounded-full

Kategorija:                     text-[#E86517] text-xs font-medium (bez pozadine)
```

---

## Što NE raditi

- ❌ Gradijenti (osim ako je baš nužno)
- ❌ Box-shadow na karticama u default stanju
- ❌ Previše narandžaste boje — samo za akcije
- ❌ Rounded dugmad koja nisu pill (rounded-full)
- ❌ Tamni header ili footer sa narandžastom
- ❌ Animacije koje traju duže od 200ms
- ❌ Više od 2 fonta ili font-weight varijante

---

## Implementacija

Kada počneš vizuelni refresh, daj Claude Code-u ovaj fajl kao kontekst uz screenshot trenutnog stanja i reci koji fajl/komponentu menja. Raditi stranicu po stranicu:

1. `components/layout/Header.tsx`
2. `components/listings/ListingCard.tsx`
3. `app/page.tsx` (homepage hero)
4. `app/[kategorija]/page.tsx`
5. `app/oglas/[slug]/page.tsx`
6. `app/(auth)/` stranice
7. `app/moj-nalog/`
