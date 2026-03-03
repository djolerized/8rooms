# motooglasi.rs — Design System Komponente

Ovaj fajl definiše tačan izgled svih UI komponenti.
Kada radiš izmene, prilaži ovaj fajl kao kontekst.

---

## Osnove

```css
--radius-sm:   6px
--radius-md:   8px
--radius-lg:   12px
--radius-xl:   16px
--radius-full: 9999px

--border:      1px solid #EBEBEB
--border-focus: 1px solid #E86517

--transition:  all 150ms ease
```

---

## Input polje

```
Label (uppercase, 11px, #717171, font-weight 600, letter-spacing 0.05em)
┌─────────────────────────────────────┐
│  Placeholder tekst (#AAAAAA)        │  ← border #EBEBEB, rounded-lg, height 44px
└─────────────────────────────────────┘
```

- **Default:** border #EBEBEB, bg white, rounded-lg, padding 12px 16px
- **Focus:** border #E86517, outline none, box-shadow none
- **Error:** border #EF4444
- **Helper tekst:** 12px, #717171, sa ℹ ikonom levo, ispod inputa
- **Counter:** desno od labele (npr. "0/2000"), 12px, #717171

```jsx
// Tailwind klase
"border border-[#EBEBEB] rounded-lg px-4 py-3 text-sm w-full
 focus:border-[#E86517] focus:outline-none focus:ring-0
 placeholder:text-[#AAAAAA]"
```

---

## Dropdown / Select

Isti stil kao input, sa chevron ikonom desno.

- **Default:** border #EBEBEB, rounded-lg, bg white
- **Focus/Open:** border #E86517
- Label uppercase iznad, isti stil kao input labela

```jsx
"border border-[#EBEBEB] rounded-lg px-4 py-3 text-sm w-full
 focus:border-[#E86517] focus:outline-none appearance-none"
```

---

## Dugmad

### Primary
```jsx
"bg-[#E86517] text-white rounded-lg px-6 py-3 font-semibold text-sm
 hover:bg-[#C4530E] transition-colors"
```
- rounded-lg (NE rounded-full)
- Sa ikonom: ikona levo, razmak 8px

### Secondary / Outlined
```jsx
"border border-[#E86517] text-[#E86517] rounded-lg px-6 py-3 font-medium text-sm
 hover:bg-[#FFF5F0] transition-colors"
```

### Ghost / Neutral
```jsx
"border border-[#EBEBEB] text-[#1A1A1A] rounded-lg px-6 py-3 font-medium text-sm
 hover:border-[#1A1A1A] transition-colors"
```

### Danger
```jsx
"bg-[#EF4444] text-white rounded-lg px-6 py-3 font-medium text-sm
 hover:bg-[#DC2626] transition-colors"
```

### Full width (forme, wizard)
Isti stilovi ali sa `w-full` klasom.

---

## Kategorija selekcija (wizard)

Outlined dugmad u redu:
- **Default:** border #EBEBEB, rounded-lg, tekst #1A1A1A, bg white
- **Aktivno:** border #E86517, tekst #E86517, bg white

```jsx
// Aktivno
"border-2 border-[#E86517] text-[#E86517] rounded-lg px-6 py-3 font-medium"
// Neaktivno  
"border border-[#EBEBEB] text-[#1A1A1A] rounded-lg px-6 py-3 font-medium"
```

---

## Checkbox

- Custom stil: kvadrat 18px, rounded-sm, border #EBEBEB
- Čekirano: narandžasta pozadina, bela kvačica
- Label desno, 14px, #1A1A1A

---

## ListingCard

```
┌─────────────────────────────────┐
│ [Novo ●]              [♡]  [ID] │  ← badges levo, heart i ID desno
│                                 │
│         S  L  I  K  A           │  ← aspect-ratio 4/3, rounded-xl gore
│                                 │
│  [PROMOVISANO ↗]                │  ← samo ako je promoted, ispod Novo
├─────────────────────────────────┤  ← bela pozadina ispod
│ Honda NC700X                    │  ← 15px, font-weight 600, #1A1A1A
│ 📍 Beograd                      │  ← 13px, #717171, pin ikona
│                                 │
│ Cena              [Pogledaj →]  │  ← label "Cena" 11px siv
│ €4,234                          │  ← 16px, bold, #E86517
└─────────────────────────────────┘
```

**Default kartica:**
```jsx
"bg-white rounded-xl border border-[#EBEBEB] overflow-hidden
 hover:shadow-md transition-shadow"
```

**Promovisana kartica:**
```jsx
"bg-white rounded-xl border-2 border-[#E86517] overflow-hidden
 hover:shadow-md transition-shadow"
// Info deo ispod slike dobija: bg-[#FFF9F5]
```

**Badge stanja (na slici, gornji levi):**
```jsx
// Novo
"bg-[#22C55E] text-white text-xs font-semibold px-2 py-1 rounded-full"
// Polovno sa garancijom
"bg-[#F59E0B] text-white text-xs font-semibold px-2 py-1 rounded-full"
// Polovno
"bg-[#6B7280] text-white text-xs font-semibold px-2 py-1 rounded-full"
```

**PROMOVISANO badge:**
```jsx
"bg-[#E86517] text-white text-xs font-semibold px-2 py-1 rounded-full
 flex items-center gap-1"
// Sa trend-up ikonom levo
```

**Heart dugme (gornji desno):**
```jsx
"w-8 h-8 rounded-full bg-white border border-[#EBEBEB] 
 flex items-center justify-center hover:border-[#E86517]"
```

**Pogledaj dugme:**
```jsx
"border border-[#E86517] text-[#E86517] text-sm rounded-lg px-3 py-1.5
 hover:bg-[#FFF5F0] transition-colors"
```

---

## Modal

```
┌─────────────────────────────────┐
│ Naslov modala              [×]  │  ← H2 bold levo, X desno
│─────────────────────────────────│
│                                 │
│  Sadržaj modala                 │
│                                 │
│  [Otkaži]        [Potvrdi →]    │  ← akcije dole desno
└─────────────────────────────────┘
```

- bg white, rounded-xl, shadow-xl
- Overlay: bg-black/50
- Padding: 24px
- Max-width: 480px, centered

---

## Wizard za postavljanje oglasa

**Header wizarda:**
```jsx
"bg-[#E86517] text-white rounded-t-xl p-6"
// Naslov: text-xl font-bold
// Subtitle: text-sm opacity-90
```

**Progress koraci:**
```
● ——————— ○ ——————— ○
1         2         3
Osnove    Spec.     Slike
```

- Aktivan kružić: bg #E86517, beli broj
- Završen: bg #E86517 sa check ikonom
- Neaktivan: border #EBEBEB, sivi broj
- Linija: narandžasta do aktivnog, siva posle
- Naziv ispod: 12px, aktivan #E86517, neaktivan #717171

**Footer wizarda:**
```
[Otkaži]    ● ● ○    [Sledeći korak →]
```
- Progress dots: narandžasti popunjeni za završene, sivi za ostale
- "KORAK X OD Y" tekst, 12px, #717171, centered

**Info box (upozorenje):**
```jsx
"bg-[#FFF5F0] border border-[#E86517]/20 rounded-lg p-4 text-sm text-[#717171]"
```

---

## Tabovi (profil, moj nalog)

```
Moji oglasi (23)    ♡ Omiljeno (3)    💬 Poruke (0)
─────────────────
```

- Aktivan tab: tekst #E86517, border-bottom 2px #E86517
- Neaktivan: tekst #717171, bez border
- Padding: 16px 0, margin-right 32px
- Font: 15px, font-weight 500 za aktivan

---

## Profil kartica (moj nalog)

```
┌─────────────────────────────────────────────┐
│ Djordje                        ✏ Uredi       │
│ [Pojedinac (Fizičko lice)]                   │
│                                              │
│ Ime i prezime: Đorđe Grubač   Telefon: ...  │
│ Adresa: ...                   Grad: ...      │
└─────────────────────────────────────────────┘
```

- bg white, rounded-xl, border #EBEBEB, padding 24px
- Tip badge: bg #F0F0F0, text #555, rounded-full, 12px
- Label: font-weight 600, #1A1A1A
- Vrednost: font-weight 400, #1A1A1A
- "Uredi" link: #717171, pencil ikona, gornji desno

---

## Iskorišćenost oglasa (progress bar)

```
Iskorišćenost oglasa                   21 / 9999
[██░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]
Možete postaviti još 9978 oglasa. [Individualan limit]
```

- Container: bg #FFF5F0, rounded-lg, padding 16px
- Broj desno: narandžast, bold
- Progress bar: bg #EBEBEB, fill #E86517, rounded-full, height 6px
- Badge "Individualan limit": bg #E8E8E8, text #555, rounded-full, 11px

---

## Akcione ikonice na karticama (moj nalog)

Mali kružići sa ikonama iznad slike:
```jsx
// Uredi (plavi)
"w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center"
// Promoviši (narandžasti)  
"w-8 h-8 rounded-full bg-[#E86517] text-white flex items-center justify-center"
// Pauziraj (žuti)
"w-8 h-8 rounded-full bg-yellow-500 text-white flex items-center justify-center"
// Aktiviraj (zeleni)
"w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center"
// Obriši (crveni)
"w-8 h-8 rounded-full bg-red-500 text-white flex items-center justify-center"
```

---

## Header

```
[Logo]  Motocikli  El.Vozila  Kacige  Odeća  Gume  Delovi  Oprema  Adresar    [+ Postavi oglas]  [👤 Profil ▾]
```

- bg white, border-bottom 1px #EBEBEB, sticky, height 64px
- Nav linkovi: 14px, font-weight 500, #1A1A1A, hover #E86517
- "Postavi oglas": bg #E86517, text white, rounded-lg, "+ " ikona levo
- Avatar dropdown: avatar + ime + chevron

---

## Footer

- bg #1A1A1A, text white
- Logo bela verzija
- Linkovi: #999999, hover white
- Kategorije i info linkovi u kolonama
- Copyright: border-top #2D2D2D, 14px, #717171

---

## Notifikacioni badge

```jsx
"absolute -top-1 -right-1 w-5 h-5 bg-[#E86517] text-white 
 text-xs rounded-full flex items-center justify-center font-bold"
```

---

## Redosled implementacije

1. Globalni CSS varijable i Tailwind config
2. `components/ui/` — Button, Input, Select, Modal, Badge
3. `components/listings/ListingCard.tsx`
4. `components/layout/Header.tsx` i `Footer.tsx`
5. `app/page.tsx` — homepage hero i filteri
6. `app/[kategorija]/page.tsx`
7. `app/oglas/[slug]/page.tsx`
8. `app/postavi-oglas/` wizard
9. `app/moj-nalog/`
10. Auth stranice
