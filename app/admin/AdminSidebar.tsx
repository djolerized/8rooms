'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  FileText,
  Users,
  Zap,
  Flag,
  BookOpen,
  Settings,
  MapPin,
  Image,
  Wallet,
  ClipboardList,
} from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/oglasi', label: 'Oglasi', icon: FileText },
  { href: '/admin/korisnici', label: 'Korisnici', icon: Users },
  { href: '/admin/promocije', label: 'Promocije', icon: Zap },
  { href: '/admin/wallet', label: 'Wallet', icon: Wallet },
  { href: '/admin/prijave', label: 'Prijave', icon: Flag },
  { href: '/admin/adresar', label: 'Adresar', icon: MapPin, exact: true },
  { href: '/admin/adresar/zahtevi', label: 'Zahtevi za preuzimanje', icon: ClipboardList },
  { href: '/admin/baneri', label: 'Baneri', icon: Image },
  { href: '/admin/sifrarnici', label: 'Šifarnici', icon: BookOpen },
  { href: '/admin/podesavanja', label: 'Podešavanja', icon: Settings },
]

export default function AdminSidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-56 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col">
      {/* Oznaka panela */}
      <div className="px-5 py-4 border-b border-gray-200">
        <span className="text-xs font-bold text-primary uppercase tracking-widest">
          Admin Panel
        </span>
      </div>

      {/* Navigacioni linkovi */}
      <nav className="flex-1 py-3 px-2 flex flex-col gap-0.5">
        {navItems.map(({ href, label, icon: Icon, exact }) => {
          const isActive = exact ? pathname === href : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-white'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-dark'
              )}
            >
              <Icon size={17} className="flex-shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
