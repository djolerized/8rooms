import type { Metadata } from 'next'

const TT_OG = '/og-images/moto-oglasi-throttle-tribe.png'
const TT_TITLE = 'Throttle Tribe'
const TT_DESCRIPTION =
  'USKORO | Platforma za ljubitelje motora i drugih dvotočkaša | Povezivanje | Komunikacija | Moto rute | Grupne vožnje | Pomoć na putu'

export const metadata: Metadata = {
  title: TT_TITLE,
  description: TT_DESCRIPTION,
  openGraph: {
    title: TT_TITLE,
    description: TT_DESCRIPTION,
    images: [{ url: TT_OG, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: [TT_OG],
  },
}

export default function ThrottleTribePage() {
  return (
    <main className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-2xl w-full text-center">
        {/* Accent line */}
        <div className="mx-auto w-16 h-1 rounded-full bg-[#E86517] mb-8" />

        <h1 className="text-3xl sm:text-4xl font-bold text-[#1A1A1A] mb-4 leading-tight">
          Uskoro!{' '}
          <span className="text-[#E86517]">Throttle Tribe</span> — Platforma
          za ljubitelje motora i drugih dvotočkaša
        </h1>

        <p className="text-[#717171] text-lg mb-10">
          Spremamo nešto posebno za vas. Evo šta možete očekivati:
        </p>

        <ul className="text-left space-y-4 mb-12 max-w-lg mx-auto">
          {[
            'Povežite se sa hiljadama ljudi iz moto zajednice',
            'Komunicirajte, družite se i dobijte praktične savete',
            'Organizujte ture za svoju ekipu',
            'Pronađite saputnike za grupnu vožnju',
            'Pratite tuđe moto rute',
            'Koristite označene mape za moto ture',
            'Dobijte pomoć na putu kada vam je potrebna',
            'Pokažite zajednici svog ljubimca na dva točka',
            'Demonstrirajte svoje veštine i znanja',
            'Ostvarite popuste kod naših moto partnera',
          ].map((item) => (
            <li key={item} className="flex items-start gap-3">
              <span className="mt-1.5 flex-shrink-0 w-2 h-2 rounded-full bg-[#E86517]" />
              <span className="text-[#1A1A1A] text-[15px] leading-relaxed">
                {item}
              </span>
            </li>
          ))}
        </ul>

        <p className="text-lg font-semibold text-[#1A1A1A] mb-10">
          I još puno toga!
        </p>

        <div className="mx-auto w-12 h-px bg-[#EBEBEB] mb-8" />

        <p className="text-xl font-semibold text-[#E86517]">
          Vidimo se uskoro!
        </p>
      </div>
    </main>
  )
}
