# motooglasi.rs — Branding i Design Tokens

---

## Logo

Dva varijante:
- `logo-color.png` — za svetle pozadine (narandžasta + tamni tekst)
- `logo-white.png` — za tamne pozadine (narandžasta + beli tekst)

---

## Paleta boja

```css
/* Primarne */
--color-primary:        #E86517;   /* Narandžasta — glavni brand akcent */
--color-primary-dark:   #C4530E;   /* Hover stanje */
--color-primary-light:  #F58140;   /* Svetlija varijanta */

/* Neutralne */
--color-dark:           #1A1A1A;   /* Skoro crna — tekst i header */
--color-gray-800:       #2D2D2D;
--color-gray-600:       #555555;
--color-gray-400:       #999999;
--color-gray-200:       #E5E5E5;
--color-gray-100:       #F5F5F5;
--color-white:          #FFFFFF;

/* Semantičke */
--color-success:        #22C55E;   /* Aktivan oglas, Novo */
--color-warning:        #F59E0B;   /* Polovno sa garancijom */
--color-error:          #EF4444;   /* Greške, Odbijen oglas */
--color-info:           #3B82F6;   /* Informacije */
```

---

## Tailwind CSS konfiguracija

```js
// tailwind.config.js
theme: {
  extend: {
    colors: {
      primary: {
        DEFAULT: '#E86517',
        dark:    '#C4530E',
        light:   '#F58140',
      },
      dark: '#1A1A1A',
    },
    fontFamily: {
      sans: ['Inter', 'sans-serif'],
    },
  }
}
```

---

## Tipografija

- **Font:** Inter (Google Fonts)
- **Headings:** Bold / Semi-bold
- **Body:** Regular (400)

| Naziv | Veličina | Težina |
|-------|----------|--------|
| H1 | 2rem (32px) | 700 |
| H2 | 1.5rem (24px) | 700 |
| H3 | 1.25rem (20px) | 600 |
| Body | 1rem (16px) | 400 |
| Small | 0.875rem (14px) | 400 |
| Tiny | 0.75rem (12px) | 400 |

---

## Komponente — stilske smernice

### Dugmad

```
Primary:   bg-primary text-white hover:bg-primary-dark
Secondary: border border-primary text-primary hover:bg-primary hover:text-white
Danger:    bg-red-500 text-white hover:bg-red-600
Ghost:     text-gray-600 hover:text-primary
```

### Kartice (ListingCard)
- Bela pozadina, suptilna senka (`shadow-sm`)
- Rounded corners (`rounded-xl`)
- Hover: blagi lift (`hover:shadow-md hover:-translate-y-0.5`)
- "Istaknuto" badge: narandžasta pozadina

### Bedževi stanja
```
Novo:                  bg-green-100 text-green-700
Polovno sa garancijom: bg-yellow-100 text-yellow-700
Polovno:               bg-gray-100 text-gray-600
```

### Header
- Svetla tema: bela pozadina, tamni tekst i linkovi
- Aktivan link / hover: narandžasta boja
- "Postavi oglas" dugme: narandžasta, puno

---

## Dark mode

Za sada **nije prioritet** — sajt koristi samo svetlu temu. Arhitektura ne treba posebno prilagođavati, ali ne koristiti hardkodirane bele pozadine tamo gde nije neophodno.

---

## Ikonice

Koristiti **Lucide React** ikonset — konzistentan, lagan, dobro se uklapa uz Inter font.

---

## Breakpoints (Tailwind default)

| Naziv | Piksel |
|-------|--------|
| sm | 640px |
| md | 768px |
| lg | 1024px |
| xl | 1280px |
| 2xl | 1536px |

Dizajn je **mobile-first**.
