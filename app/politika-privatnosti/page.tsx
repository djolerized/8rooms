import Link from "next/link";
import { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";

const PP_OG = "/og-images/moto-oglasi-politika-privatnosti.png";
const PP_TITLE = "Politika privatnosti";
const PP_DESCRIPTION =
  "Saznajte kako platforma Moto oglasi rukuje vašim podacima. Koji podaci se prikupljaju i po kom pravnom osnovu. Bezbednost podataka i vaša prava.";

export const metadata: Metadata = {
  title: PP_TITLE,
  description: PP_DESCRIPTION,
  openGraph: {
    title: PP_TITLE,
    description: PP_DESCRIPTION,
    images: [{ url: PP_OG, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: [PP_OG],
  },
};

async function getPrivacyHtml(): Promise<string> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("global_settings")
    .select("value")
    .eq("key", "privacy_policy")
    .single();
  return data?.value || "";
}

export default async function PolitikaPrivatnostiPage() {
  const html = await getPrivacyHtml();

  return (
    <main className="mx-auto max-w-[800px] px-4 py-12">
      {/* Breadcrumb */}
      <nav className="mb-8 text-sm text-gray-500">
        <Link href="/" className="hover:text-primary">
          Početna
        </Link>
        <span className="mx-2">&gt;</span>
        <span className="text-gray-900">Politika privatnosti</span>
      </nav>

      <article className="prose-legal">
        <h1 className="mb-2 text-3xl font-bold text-dark">
          Politika privatnosti
        </h1>
        <p className="mb-8 text-sm text-gray-500">
          Poslednje ažuriranje: mart 2026.
        </p>

        {html ? (
          <div
            className="space-y-3 leading-[1.7] text-gray-700 [&_h2]:mb-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-dark [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-dark [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1 [&_section]:mb-8 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm [&_th]:border [&_th]:border-[#EBEBEB] [&_th]:bg-gray-50 [&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:font-semibold [&_th]:text-dark [&_td]:border [&_td]:border-[#EBEBEB] [&_td]:px-4 [&_td]:py-3"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <FallbackContent />
        )}
      </article>
    </main>
  );
}

function FallbackContent() {
  return (
    <>
      <Section title="1. Uvod">
        <p>
          Ova Politika privatnosti opisuje kako motooglasi.rs (u daljem
          tekstu: &quot;mi&quot;, &quot;nas&quot;, &quot;Platforma&quot;),
          koji je u vlasništvu [Naziv privrednog subjekta], prikuplja, koristi
          i štiti vaše lične podatke.
        </p>
        <p>
          Postupamo u skladu sa Zakonom o zaštiti podataka o ličnosti
          Republike Srbije (&quot;Sl. glasnik RS&quot;, br. 87/2018) (u
          daljem tekstu: ZZPL), koji je usklađen sa evropskom Uredbom GDPR.
        </p>
      </Section>

      <Section title="2. Rukovalac podacima">
        <p>
          <strong>Rukovalac podacima o ličnosti:</strong>
        </p>
        <p>
          [Naziv privrednog subjekta]
          <br />
          [Adresa]
          <br />
          [Grad, poštanski broj]
          <br />
          Republika Srbija
          <br />
          E-pošta: kontakt@motooglasi.rs
        </p>
      </Section>

      <Section title="3. Koje podatke prikupljamo">
        <h3 className="mb-2 mt-4 text-base font-semibold text-dark">
          3.1. Podaci koje nam direktno pružate:
        </h3>
        <ul>
          <li>
            <strong>Podaci o nalogu:</strong> ime i prezime, e-mail adresa,
            lozinka (čuvamo je u hashovanom obliku), broj telefona, grad,
            adresa
          </li>
          <li>
            <strong>Podaci o firmi</strong> (za poslovne korisnike): naziv
            firme, PIB, logo, cover slika, kontakt podaci, radno vreme, opis
          </li>
          <li>
            <strong>Sadržaj oglasa:</strong> tekst, slike, cene i ostale
            informacije koje unosite u oglas
          </li>
          <li>
            <strong>Poruke:</strong> sadržaj razmenjenih poruka između
            korisnika
          </li>
        </ul>

        <h3 className="mb-2 mt-4 text-base font-semibold text-dark">
          3.2. Podaci koje prikupljamo automatski:
        </h3>
        <ul>
          <li>IP adresa i podaci o uređaju</li>
          <li>Podaci o pretraživaču</li>
          <li>Stranice koje posetite i vreme provedeno na njima</li>
          <li>Podaci o pretrazi i filtriranju</li>
        </ul>

        <h3 className="mb-2 mt-4 text-base font-semibold text-dark">
          3.3. Podaci koje ne prikupljamo:
        </h3>
        <ul>
          <li>
            Podatke o platnim karticama (obrađuju ih naši platni procesori)
          </li>
          <li>Podatke o deci mlađoj od 16 godina</li>
        </ul>
      </Section>

      <Section title="4. Svrha i pravni osnov obrade">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="border border-[#EBEBEB] bg-gray-50 px-4 py-3 text-left font-semibold text-dark">
                  Svrha obrade
                </th>
                <th className="border border-[#EBEBEB] bg-gray-50 px-4 py-3 text-left font-semibold text-dark">
                  Pravni osnov
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Pružanje usluge (registracija, oglasi, poruke)
                </td>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Izvršenje ugovora (čl. 12 ZZPL)
                </td>
              </tr>
              <tr>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Slanje transakcijskih e-mailova (potvrda registracije, nova
                  poruka)
                </td>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Izvršenje ugovora
                </td>
              </tr>
              <tr>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Poboljšanje platforme i analitika
                </td>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Legitimni interes
                </td>
              </tr>
              <tr>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Marketinške komunikacije
                </td>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Pristanak korisnika
                </td>
              </tr>
              <tr>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Sprečavanje prevara i zloupotreba
                </td>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Legitimni interes
                </td>
              </tr>
              <tr>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Ispunjavanje zakonskih obaveza
                </td>
                <td className="border border-[#EBEBEB] px-4 py-3">
                  Zakonska obaveza
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="5. Koliko dugo čuvamo podatke">
        <ul>
          <li>
            <strong>Podaci o nalogu:</strong> dok je nalog aktivan + 2 godine
            nakon brisanja
          </li>
          <li>
            <strong>Oglasi:</strong> 60 dana nakon isteka + 1 godina u arhivi
          </li>
          <li>
            <strong>Poruke:</strong> 2 godine od poslednje razmene
          </li>
          <li>
            <strong>Log podaci:</strong> 90 dana
          </li>
          <li>
            <strong>Finansijske transakcije:</strong> 10 godina (zakonska
            obaveza)
          </li>
        </ul>
      </Section>

      <Section title="6. Deljenje podataka sa trećim licima">
        <p>
          Vaše podatke ne prodajemo trećim licima. Podatke možemo podeliti sa:
        </p>
        <ul>
          <li>
            <strong>Pružaocima usluga</strong> (hosting, e-mail servis,
            analitika) koji obrađuju podatke u naše ime i uz ugovornu obavezu
            zaštite
          </li>
          <li>
            <strong>Nadležnim organima</strong> kada to zahteva zakon ili
            sudska odluka
          </li>
          <li>
            <strong>Novim vlasnikom</strong> u slučaju statusnih promena, uz
            prethodnu obavest korisnicima
          </li>
        </ul>
      </Section>

      <Section title="7. Vaša prava">
        <p>U skladu sa ZZPL, imate pravo da:</p>
        <ul>
          <li>
            <strong>Pristupite</strong> podacima koje čuvamo o vama
          </li>
          <li>
            <strong>Ispravite</strong> netačne podatke
          </li>
          <li>
            <strong>Obrišete</strong> podatke (&quot;pravo na zaborav&quot;)
          </li>
          <li>
            <strong>Ograničite</strong> obradu vaših podataka
          </li>
          <li>
            <strong>Prenesete</strong> podatke drugom rukovaocu (prenosivost
            podataka)
          </li>
          <li>
            <strong>Prigovorite</strong> obradi zasnovanoj na legitimnom
            interesu
          </li>
          <li>
            <strong>Opozovete pristanak</strong> u svakom trenutku (ne utiče
            na zakonitost prethodne obrade)
          </li>
        </ul>
        <p>
          Za ostvarivanje ovih prava pišite nam na:{" "}
          <strong>kontakt@motooglasi.rs</strong>
        </p>
        <p>Na vaš zahtev odgovorićemo u roku od 30 dana.</p>
        <p>
          Imate pravo da podnesete pritužbu Povereniku za informacije od
          javnog značaja i zaštitu podataka o ličnosti Republike Srbije
          (www.poverenik.rs).
        </p>
      </Section>

      <Section title="8. Kolačići (Cookies)">
        <p>Koristimo kolačiće za:</p>
        <ul>
          <li>
            <strong>Neophodne kolačiće:</strong> funkcionisanje sajta (sesija,
            autentifikacija) — ne možete ih isključiti
          </li>
          <li>
            <strong>Analitičke kolačiće:</strong> razumevanje kako koristite
            sajt — možete ih odbiti
          </li>
        </ul>
        <p>
          Upravljanje kolačićima možete vršiti kroz podešavanja vašeg
          pretraživača.
        </p>
      </Section>

      <Section title="9. Bezbednost podataka">
        <p>
          Primenjujemo tehničke i organizacione mere zaštite, uključujući:
        </p>
        <ul>
          <li>HTTPS enkripciju celokupnog saobraćaja</li>
          <li>
            Hashovanje lozinki (ne čuvamo lozinke u čitljivom obliku)
          </li>
          <li>Ograničen pristup podacima — samo ovlašćeni zaposleni</li>
          <li>Redovne bezbednosne provere</li>
        </ul>
        <p>
          U slučaju povrede bezbednosti podataka koja može ugroziti vaša
          prava, obavestićemo vas i nadležni organ u zakonom propisanom roku.
        </p>
      </Section>

      <Section title="10. Prenos podataka izvan Srbije">
        <p>
          Vaši podaci se obrađuju u okviru EU/EEA ili od strane pružalaca
          usluga koji garantuju odgovarajući nivo zaštite u skladu sa ZZPL.
        </p>
      </Section>

      <Section title="11. Izmene Politike privatnosti">
        <p>
          O značajnim izmenama ove Politike obavestićemo vas putem e-pošte ili
          obaveštenjem na Platformi najmanje 15 dana pre stupanja na snagu.
        </p>
      </Section>

      <Section title="12. Kontakt">
        <p>
          Za sva pitanja vezana za privatnost i zaštitu podataka:
        </p>
        <p>
          <strong>E-pošta:</strong> kontakt@motooglasi.rs
          <br />
          <strong>Adresa:</strong> [Naziv privrednog subjekta], [Adresa],
          [Grad]
        </p>
      </Section>
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-8">
      <h2 className="mb-4 text-xl font-bold text-dark">{title}</h2>
      <div className="space-y-3 leading-[1.7] text-gray-700 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
    </section>
  );
}
