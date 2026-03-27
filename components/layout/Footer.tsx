import Link from 'next/link'
import Image from 'next/image'
import { FaYoutube, FaFacebook, FaInstagram, FaTiktok, FaXTwitter, FaLinkedin } from 'react-icons/fa6'

const SOCIAL_LINKS = [
  { label: 'YouTube', href: 'https://www.youtube.com/@motooglasi', icon: FaYoutube },
  { label: 'Facebook', href: 'https://www.facebook.com/motooglasi/', icon: FaFacebook },
  { label: 'Instagram', href: 'https://www.instagram.com/motooglasi.rs', icon: FaInstagram },
  { label: 'TikTok', href: 'https://www.tiktok.com/@motooglasi.rs', icon: FaTiktok },
  { label: 'X', href: 'https://x.com/motooglasirs', icon: FaXTwitter },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/company/motooglasi/', icon: FaLinkedin },
]

const CATEGORY_LINKS = [
  { label: 'Motocikli', href: '/motocikli' },
  { label: 'Skuteri', href: '/skuteri' },
  { label: 'Kvadovi', href: '/kvadovi' },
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
  { label: 'Adresar', href: '/adresar' },
]

export default function Footer() {
  return (
    <footer className="hidden md:block bg-[#1A1A1A] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">

          {/* Logo + opis */}
          <div className="flex flex-col gap-4">
            <Link href="/" className="inline-block">
              <Image
                src="/moto-oglasi-dark.svg"
                alt="motooglasi.rs"
                width={160}
                height={36}
              />
            </Link>
            <p className="text-[14px] text-[#999999] leading-relaxed max-w-xs">
              Oglasnik za motocikliste. Kupi ili prodaj motocikl,
              opremu i delove — brzo i jednostavno.
            </p>
            <div className="flex items-center gap-4">
              {SOCIAL_LINKS.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <Icon size={20} />
                </a>
              ))}
            </div>
          </div>

          {/* Kategorije */}
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#999999] mb-4">
              Kategorije
            </h3>
            <ul className="flex flex-col gap-2">
              {CATEGORY_LINKS.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-[14px] text-[#999999] hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Informacije */}
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#999999] mb-4">
              Informacije
            </h3>
            <ul className="flex flex-col gap-2">
              {INFO_LINKS.map(({ label, href }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-[14px] text-[#999999] hover:text-white transition-colors"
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
      <div className="border-t border-[#2D2D2D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-[14px] text-[#717171] text-center">
            © {new Date().getFullYear()} motooglasi.rs — Sva prava zadržana
          </p>
        </div>
      </div>
    </footer>
  )
}
