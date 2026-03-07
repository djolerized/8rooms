'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'

const tabs = [
  { href: '/admin/sifrarnici/gradovi', label: 'Gradovi' },
  { href: '/admin/sifrarnici/proizvodjaci', label: 'Proizvođači' },
  { href: '/admin/sifrarnici/modeli', label: 'Modeli' },
  { href: '/admin/sifrarnici/promocije', label: 'Paketi promocija' },
  { href: '/admin/sifrarnici/sadrzaj-kategorija', label: 'Sadržaj kategorija' },
]

export default function SifarniciLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <div>
      <h1 className="text-2xl font-bold text-dark mb-5">Šifarnici</h1>

      <div className="flex gap-1 border-b border-gray-200 mb-6">
        {tabs.map(({ href, label }) => {
          const isActive = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'px-4 py-2 text-sm font-medium rounded-t-md transition-colors -mb-px border-b-2',
                isActive
                  ? 'border-primary text-primary bg-white'
                  : 'border-transparent text-gray-500 hover:text-dark hover:border-gray-300'
              )}
            >
              {label}
            </Link>
          )
        })}
      </div>

      {children}
    </div>
  )
}
