import Link from "next/link";
import { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";

const UK_OG = "/og-images/moto-oglasi-uslovi-koriscenja.png";
const UK_TITLE = "Uslovi korišćenja";
const UK_DESCRIPTION =
  "Saznajte Uslove korišćenja platforme Moto oglasi. Šta je dozvoljeno a šta nije dozvoljeno. Jasna pravila za normalno i neometano funkcionisanje Moto oglasa.";

export const metadata: Metadata = {
  title: UK_TITLE,
  description: UK_DESCRIPTION,
  openGraph: {
    title: UK_TITLE,
    description: UK_DESCRIPTION,
    images: [{ url: UK_OG, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: [UK_OG],
  },
};

async function getTermsHtml(): Promise<string> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("global_settings")
    .select("value")
    .eq("key", "terms_of_service")
    .single();
  return data?.value || "";
}

export default async function UsloviKoriscenjaPage() {
  const html = await getTermsHtml();

  return (
    <main className="mx-auto max-w-[800px] px-4 py-12">
      {/* Breadcrumb */}
      <nav className="mb-8 text-sm text-gray-500">
        <Link href="/" className="hover:text-primary">
          Početna
        </Link>
        <span className="mx-2">&gt;</span>
        <span className="text-gray-900">Uslovi korišćenja</span>
      </nav>

      <article className="prose-legal">
        <h1 className="mb-2 text-3xl font-bold text-dark">
          Uslovi korišćenja
        </h1>
        <p className="mb-8 text-sm text-gray-500">
          Poslednje ažuriranje: mart 2026.
        </p>

        {html ? (
          <div
            className="space-y-3 leading-[1.7] text-gray-700 [&_h2]:mb-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-dark [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-dark [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1 [&_section]:mb-8"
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
      <Section title="1. Opšte odredbe">
        <p>
          Ovi Uslovi korišćenja uređuju korišćenje internet sajta
          motooglasi.rs (u daljem tekstu: &quot;Platforma&quot;), koji je u
          vlasništvu i kojim upravlja [Naziv privrednog subjekta], sa
          sedištem u [adresa], matični broj [broj], PIB [broj] (u daljem
          tekstu: &quot;Operator&quot;).
        </p>
        <p>
          Korišćenjem Platforme, korisnik potvrđuje da je pročitao, razumeo i
          prihvatio ove Uslove korišćenja u celosti. Ukoliko se ne slažete sa
          ovim uslovima, molimo vas da prestanete sa korišćenjem Platforme.
        </p>
      </Section>

      <Section title="2. Predmet usluge">
        <p>
          Platforma motooglasi.rs je oglasni servis koji korisnicima
          omogućava:
        </p>
        <ul>
          <li>
            Pregled oglasa za prodaju motocikala, električnih vozila, opreme,
            delova i ostale moto robe
          </li>
          <li>Postavljanje sopstvenih oglasa (registrovanim korisnicima)</li>
          <li>
            Komunikaciju između kupaca i prodavaca putem internog sistema
            poruka
          </li>
          <li>
            Pristup Moto adresaru — direktorijumu moto preduzeća u Srbiji
          </li>
        </ul>
        <p>
          Operator nastupa isključivo kao posrednik između korisnika i ne
          učestvuje u transakcijama između kupaca i prodavaca.
        </p>
      </Section>

      <Section title="3. Registracija i korisnički nalog">
        <p>
          <strong>3.1.</strong> Postavljanje oglasa zahteva registraciju.
          Korisnik je dužan da pri registraciji unese tačne i potpune podatke.
        </p>
        <p>
          <strong>3.2.</strong> Korisnik je odgovoran za čuvanje lozinke i sve
          aktivnosti koje se odvijaju putem njegovog naloga. O svakoj
          neovlašćenoj upotrebi naloga korisnik je dužan da odmah obavesti
          Operatora.
        </p>
        <p>
          <strong>3.3.</strong> Zabranjeno je kreiranje lažnih naloga, upotreba
          tuđih podataka ili bilo koji oblik lažnog predstavljanja.
        </p>
        <p>
          <strong>3.4.</strong> Operator zadržava pravo da bez prethodne najave
          obriše ili suspenduje nalog korisnika koji krši ove Uslove.
        </p>
      </Section>

      <Section title="4. Pravila postavljanja oglasa">
        <p>
          <strong>4.1.</strong> Korisnik je isključivo odgovoran za sadržaj
          oglasa koji postavlja.
        </p>
        <p>
          <strong>4.2.</strong> Zabranjeno je postavljanje oglasa koji:
        </p>
        <ul>
          <li>Sadrže netačne, lažne ili obmanjujuće informacije</li>
          <li>
            Oglašavaju robu ili usluge čija je prodaja zabranjena zakonom
          </li>
          <li>
            Sadrže uvredljiv, diskriminatorski ili na drugi način neprikladan
            sadržaj
          </li>
          <li>Predstavljaju duplikate postojećih oglasa</li>
          <li>Nisu u skladu sa kategorijom u kojoj su postavljeni</li>
        </ul>
        <p>
          <strong>4.3.</strong> Svaki oglas mora biti za jedan predmet prodaje.
          Zabranjeno je postavljanje više predmeta u jednom oglasu.
        </p>
        <p>
          <strong>4.4.</strong> Cene moraju biti realne i odgovarati stvarnoj
          prodajnoj ceni. U skladu sa Zakonom Republike Srbije o oglašavanju,
          zabranjeno je obmanjujuće oglašavanje, uključujući unošenje netačnih
          ili fiktivnih cena.
        </p>
        <p>
          <strong>4.5.</strong> Operator zadržava pravo da bez obrazloženja
          ukloni oglas koji smatra neprikladnim ili koji krši ove Uslove.
        </p>
      </Section>

      <Section title="5. Trajanje oglasa i promotivne usluge">
        <p>
          <strong>5.1.</strong> Besplatni oglasi ostaju aktivni 60 dana od dana
          postavljanja, nakon čega automatski ističu.
        </p>
        <p>
          <strong>5.2.</strong> Operator nudi plaćene promotivne usluge
          (isticanje oglasa, vraćanje na vrh liste) čije cene i uslovi su
          navedeni na Platformi.
        </p>
        <p>
          <strong>5.3.</strong> Plaćene usluge se ne refundiraju osim u
          slučajevima predviđenim zakonom.
        </p>
      </Section>

      <Section title="6. Odgovornost Operatora">
        <p>
          <strong>6.1.</strong> Operator ne garantuje tačnost, potpunost ni
          istinitost sadržaja oglasa koje postavljaju korisnici.
        </p>
        <p>
          <strong>6.2.</strong> Operator nije strana u transakcijama između
          korisnika i ne snosi odgovornost za eventualne sporove, štete ili
          gubitke nastale u vezi sa kupoprodajom.
        </p>
        <p>
          <strong>6.3.</strong> Operator ne garantuje neprekidnu dostupnost
          Platforme i zadržava pravo na privremeni prekid rada radi
          održavanja.
        </p>
        <p>
          <strong>6.4.</strong> U najvećoj meri dozvoljenoj zakonom, ukupna
          odgovornost Operatora prema korisniku ograničena je na iznos koji je
          korisnik uplatio za usluge u prethodnih 12 meseci.
        </p>
      </Section>

      <Section title="7. Intelektualna svojina">
        <p>
          <strong>7.1.</strong> Sva prava intelektualne svojine na Platformi
          (dizajn, kod, logotip, tekstovi) su vlasništvo Operatora ili su
          licencirana od trećih lica.
        </p>
        <p>
          <strong>7.2.</strong> Postavljanjem oglasa, korisnik Operatoru
          dodeljuje neekskluzivnu, besplatnu licencu za prikazivanje sadržaja
          oglasa na Platformi i u promotivne svrhe.
        </p>
        <p>
          <strong>7.3.</strong> Zabranjeno je preuzimanje, kopiranje ili dalje
          korišćenje sadržaja Platforme bez pisane saglasnosti Operatora.
        </p>
      </Section>

      <Section title="8. Zabranjene aktivnosti">
        <p>Zabranjeno je:</p>
        <ul>
          <li>
            Automatsko preuzimanje podataka (scraping) bez pisane saglasnosti
            Operatora
          </li>
          <li>Pokušaji neovlašćenog pristupa sistemu</li>
          <li>Slanje neželjenih poruka (spam) drugim korisnicima</li>
          <li>Bilo kakvo ometanje rada Platforme</li>
        </ul>
      </Section>

      <Section title="9. Izmene Uslova">
        <p>
          Operator zadržava pravo izmene ovih Uslova. O značajnim izmenama
          korisnici će biti obavešteni putem e-pošte ili obaveštenjem na
          Platformi. Nastavak korišćenja Platforme nakon stupanja izmena na
          snagu smatra se prihvatanjem novih Uslova.
        </p>
      </Section>

      <Section title="10. Merodavno pravo i rešavanje sporova">
        <p>
          Na ove Uslove primenjuje se pravo Republike Srbije. Za rešavanje
          sporova nadležan je stvarno nadležni sud u Beogradu.
        </p>
      </Section>

      <Section title="11. Kontakt">
        <p>
          Za sva pitanja u vezi sa ovim Uslovima možete nas kontaktirati na:{" "}
          <strong>kontakt@motooglasi.rs</strong>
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
