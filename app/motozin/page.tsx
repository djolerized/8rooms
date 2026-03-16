import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Motozin | Moto magazin kakav su ljubitelji dvotočkaša dugo čekali',
  description:
    'Najnovije moto vesti, recenzije proizvoda, najave događaja, intervjui, korisne informacije i saveti za početnike',
}

export default function MotozinPage() {
  return (
    <main className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-2xl w-full text-center">
        {/* Accent line */}
        <div className="mx-auto w-16 h-1 rounded-full bg-[#E86517] mb-8" />

        <h1 className="text-3xl sm:text-4xl font-bold text-[#1A1A1A] mb-4 leading-tight">
          Uskoro!{' '}
          <span className="text-[#E86517]">Motozin</span> — Moto magazin
          kakav su ljubitelji dvotočkaša dugo čekali
        </h1>

        <p className="text-[#717171] text-lg mb-10">
          Spremamo nešto posebno za vas. Evo šta možete očekivati:
        </p>

        <ul className="text-left space-y-4 mb-12 max-w-lg mx-auto">
          {[
            'Saznajte najnovije vesti iz moto industrije i moto sporta',
            'Pročitajte recenzije proizvoda',
            'Pogledajte detaljne testove motocikala i moto opreme',
            'Saznajte za najave svih bitnijih moto događaja u Srbiji i regionu',
            'Intervjui sa poznatim i uticajnim ljudima iz moto sveta',
            'Saveti za moto početnike',
            'Korisne informacije za iskusne motoriste',
            'Promotivne akcije naših moto partnera',
          ].map((item) => (
            <li key={item} className="flex items-start gap-3">
              <span className="mt-1.5 flex-shrink-0 w-2 h-2 rounded-full bg-[#E86517]" />
              <span className="text-[#1A1A1A] text-[15px] leading-relaxed">
                {item}
              </span>
            </li>
          ))}
        </ul>

        <div className="mx-auto w-12 h-px bg-[#EBEBEB] mb-8" />

        <p className="text-xl font-semibold text-[#E86517]">
          Vidimo se i čitamo se uskoro!
        </p>
      </div>
    </main>
  )
}
