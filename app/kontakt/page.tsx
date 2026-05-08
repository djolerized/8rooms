import Link from "next/link";
import { Metadata } from "next";
import KontaktForm from "./KontaktForm";

const KONTAKT_OG = "/og-images/moto-oglasi-kontakt.png";
const KONTAKT_TITLE = "Kontakt";
const KONTAKT_DESCRIPTION =
  "Otvoreni smo za sve vaše sugestije, komentare i kritike. Možete nam pisati na email ili nam se obratiti preko kontakt forme.";

export const metadata: Metadata = {
  title: KONTAKT_TITLE,
  description: KONTAKT_DESCRIPTION,
  openGraph: {
    title: KONTAKT_TITLE,
    description: KONTAKT_DESCRIPTION,
    images: [{ url: KONTAKT_OG, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: [KONTAKT_OG],
  },
};

export default function KontaktPage() {
  return (
    <main className="mx-auto max-w-[800px] px-4 py-12">
      {/* Breadcrumb */}
      <nav className="mb-8 text-sm text-gray-500">
        <Link href="/" className="hover:text-primary">
          Početna
        </Link>
        <span className="mx-2">&gt;</span>
        <span className="text-gray-900">Kontakt</span>
      </nav>

      <h1 className="mb-6 text-3xl font-bold text-dark">Kontakt</h1>

      <div className="mb-10 space-y-3 leading-[1.7] text-gray-700">
        <p>
          Imate pitanje, sugestiju ili problem? Javite nam se putem forme ispod
          ili direktno na email:
        </p>
        <p>
          <a
            href="mailto:kontakt@motooglasi.rs"
            className="font-semibold text-primary hover:underline"
          >
            kontakt@motooglasi.rs
          </a>
        </p>
      </div>

      <KontaktForm />
    </main>
  );
}
