import Link from 'next/link'
import Image from 'next/image'

const CATEGORY_LINKS = [
  { label: 'Motocikli', href: '/motocikli' },
  { label: 'El. Vozila', href: '/elektricna-vozila' },
  { label: 'Kacige', href: '/kacige' },
  { label: 'Odeća', href: '/odeca' },
  { label: 'Obuća', href: '/obuca' },
  { label: 'Gume', href: '/gume' },
  { label: 'Delovi', href: '/delovi' },
  { label: 'Oprema', href: '/oprema' },
]

const INFO_LINKS = [
  { label: 'O nama', href: '/o-nama' },
  { label: 'Kontakt', href: '/kontakt' },
  { label: 'Uslovi korišćenja', href: '/uslovi-koriscenja' },
  { label: 'Politika privatnosti', href: '/politika-privatnosti' },
]

export default function Footer() {
  return (
    <footer className="bg-dark text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">

          {/* Logo + opis */}
          <div className="flex flex-col gap-4">
            <Link href="/" className="inline-block">
              <Image
                src="/moto-oglasi-light.svg"
                alt="motooglasi.rs"
                width={160}
                height={36}
              />
            </Link>
            <p className="text-sm text-gray-400 leading-relaxed max-w-xs">
              Najveći srpski oglasnik za motocikliste. Kupi ili prodaj motocikl,
              opremu i delove — brzo i jednostavno.
            </p>
          </div>

          {/* Kategorije */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-4">
              Kategorije
            </h3>
            <ul className="flex flex-col gap-2">
              {CATEGORY_LINKS.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-gray-400 hover:text-primary transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Informacije */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-4">
              Informacije
            </h3>
            <ul className="flex flex-col gap-2">
              {INFO_LINKS.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-gray-400 hover:text-primary transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>
      </div>

      {/* Copyright bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-xs text-gray-500 text-center">
            © 2025 motooglasi.rs — Sva prava zadržana
          </p>
        </div>
      </div>
    </footer>
  )
}
