import Link from "next/link";
import { Metadata } from "next";

const ONAMA_OG = "/og-images/moto-oglasi-onama.png";
const ONAMA_TITLE = "O nama";
const ONAMA_DESCRIPTION =
  "Saznajte više o nama, koje su mogućnosti platforme Moto oglasi i šta nas izdvaja od drugih. Planovi za dalji razvoj u skladu sa potrebama moto zajednice.";

export const metadata: Metadata = {
  title: ONAMA_TITLE,
  description: ONAMA_DESCRIPTION,
  openGraph: {
    title: ONAMA_TITLE,
    description: ONAMA_DESCRIPTION,
    images: [{ url: ONAMA_OG, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: [ONAMA_OG],
  },
};

export default function ONamaPage() {
  return (
    <main className="mx-auto max-w-[800px] px-4 py-12">
      {/* Breadcrumb */}
      <nav className="mb-8 text-sm text-gray-500">
        <Link href="/" className="hover:text-primary">
          Početna
        </Link>
        <span className="mx-2">&gt;</span>
        <span className="text-gray-900">O nama</span>
      </nav>

      <h1 className="mb-6 text-3xl font-bold text-dark">O nama</h1>

      <div className="space-y-5 leading-[1.7] text-gray-700">
        <p>
          <strong>MotoOglasi.rs</strong> je specijalizovana oglasna platforma
          namenjena motociklistima u Srbiji. Naš cilj je da na jednom mestu
          okupimo sve ljubitelje dvotočkaša — bilo da tražite svoj prvi
          motocikl, prodajete opremu ili želite da pronađete delove za vaš
          motor.
        </p>

        <p>
          Za razliku od opštih oglasnika, MotoOglasi.rs je u potpunosti
          prilagođen potrebama moto zajednice. Kod nas ćete naći detaljne
          filtere po tipu motocikla, marki, modelu, kubikazi i godini
          proizvodnje — sve što vam je potrebno da brzo pronađete ono što
          tražite.
        </p>

        <p>
          Platforma pokriva širok spektar kategorija: motocikle svih vrsta
          (naked, sportski, touring, enduro, čopere, skutere), električnih
          motocikala, kaciga, moto odeće, obuće, guma i razne dodatne opreme.
        </p>

        <p>
          Verujemo u transparentnost, sigurnost i jednostavnost. Svaki oglas
          prolazi proveru, a naš sistem poruka omogućava bezbednu komunikaciju
          između kupaca i prodavaca bez potrebe za razmenom ličnih podataka.
        </p>

        <p>
          Bilo da ste iskusni motociklista ili tek ulazite u svet motociklizma,
          MotoOglasi.rs je tu da vam pomogne da pronađete tačno ono što vam
          treba.
        </p>

        <p>
          Za sva pitanja i sugestije, slobodno nas{" "}
          <Link href="/kontakt" className="text-primary hover:underline">
            kontaktirajte
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
