# motooglasi.rs — Project Overview

## Šta je projekat?

**motooglasi.rs** je specijalizovana oglasna platforma za motociklističku zajednicu u Srbiji. Fokus je na prodaji i kupovini motocikala, opreme, odeće i delova — slično kao Polovni Automobili, ali isključivo za moto tržište.

---

## Tehnološki stack

- **Frontend/Backend:** Next.js 14 (App Router)
- **Baza podataka i Auth:** Supabase (PostgreSQL + Supabase Auth)
- **Stilizacija:** Tailwind CSS
- **Deployment:** Vercel

---

## Korisnici

| Tip | Opis |
|-----|------|
| **Gost** | Može da pretražuje i gleda oglase bez registracije |
| **Registrovani korisnik** | Može da postavlja oglase, šalje poruke, upravlja profilom |
| **Firma/Diler** | Kao registrovani korisnik, ali sa firmenim profilom |
| **Admin** | Upravlja platformom, korisnicima, oglasima |

---

## Kategorije oglasa

Svaka kategorija ima specifičan skup polja koja korisnik popunjava:

1. **Motocikli** — marka, model, godište, kubikaža, kilometraža, tip motocikla, boja, stanje...
2. **Električna vozila** — marka, model, godište, domet, snaga, punjač, baterija...
3. **Kacige** — marka, veličina, tip (integralna, jet, modular...), stanje...
4. **Odeća** — tip (jakna, pantalone, kombinezon...), marka, veličina, materijal, stanje...
5. **Obuća** — marka, veličina, tip, stanje...
6. **Gume** — dimenzija, marka, tip (prednja/zadnja), stanje, pređeno km...
7. **Delovi i oprema** — kategorija dela, kompatibilnost (marka/model motocikla), stanje...
8. **Kvadovi** — marka, model, godište, tip (sportski/radni/dečiji/električni), kubikaža, snaga, pogon...

---

## Ključne funkcionalnosti

### Oglasi
- Postavljanje oglasa sa specifičnim poljima po kategoriji
- Pretraga i filtriranje po kategoriji, ceni, lokaciji, stanju...
- Detaljna stranica oglasa sa galerijom slika
- Kontakt prodavca putem internih poruka

### Korisnici
- Registracija i logovanje (email/lozinka)
- Korisnički profil sa listom oglasa
- Firmeni profil za dilere

### Promocije (monetizacija)
- Isticanje oglasa (featured) — pojavljuje se na vrhu pretrage
- Bump — vraćanje oglasa na vrh liste
- Moguće: istaknuti oglasi na homepage-u

### Admin panel
- Pregled i moderacija oglasa
- Upravljanje korisnicima
- Pregled promocija i plaćanja

### Poruke
- Interni sistem poruka između korisnika
- Notifikacije o novim porukama

---

## Stranice (sitemap visoki nivo)

- `/` — Homepage sa istaknutim oglasima i pretragom
- `/oglasi/[kategorija]` — Lista oglasa po kategoriji
- `/kvadovi/[tip-ili-marka]` — Potkategorija kvadova po tipu ili marki
- `/oglas/[slug]` — Detaljna stranica oglasa
- `/postavi-oglas` — Forma za postavljanje oglasa (auth required)
- `/profil/[username]` — Javni profil korisnika
- `/moj-nalog` — Upravljanje sopstvenim nalima i oglasima
- `/poruke` — Inbox
- `/admin` — Admin panel (admin only)
- `/registracija`, `/prijava` — Auth stranice

---

## Poslovni model

Osnovna funkcionalnost je **besplatna** — registracija, postavljanje oglasa, pretraga, poruke.

Prihod se generiše kroz **plaćene promocije oglasa**:
- Istaknuti oglas (featured)
- Bump oglas (refresh na vrh liste)
- Moguće: Premium prikaz na homepage-u
