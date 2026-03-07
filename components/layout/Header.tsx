'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { Menu, X, ChevronDown, MessageCircle, Plus } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

const NAV_LINKS = [
  { label: 'Motocikli', href: '/motocikli' },
  { label: 'El. Vozila', href: '/elektricna-vozila' },
  { label: 'Kacige', href: '/kacige' },
  { label: 'Odeća', href: '/odeca' },
  { label: 'Obuća', href: '/obuca' },
  { label: 'Gume', href: '/gume' },
  { label: 'Delovi', href: '/delovi' },
  { label: 'Oprema', href: '/oprema' },
  { label: 'Kvadovi', href: '/kvadovi' },
]

export default function Header() {
  const { session, supabase } = useSupabase()
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Backdrop-blur samo kad je korisnik skrolovao
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Badge — broj nepročitanih poruka
  useEffect(() => {
    const userId = session?.user?.id
    if (!userId) {
      setUnreadCount(0)
      return
    }

    let cancelled = false

    async function fetchUnread() {
      const { data: convs } = await supabase
        .from('conversations')
        .select('id')
        .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)

      const ids = convs?.map((c: { id: number }) => c.id) ?? []
      if (!ids.length) {
        if (!cancelled) setUnreadCount(0)
        return
      }

      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .in('conversation_id', ids)
        .eq('is_read', false)
        .neq('sender_id', userId)

      if (!cancelled) setUnreadCount(count ?? 0)
    }

    fetchUnread()

    const channel = supabase
      .channel('header-unread')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, fetchUnread)
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [session?.user?.id, supabase])

  // Zatvori dropdown klikom van njega
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Zatvori mobilni meni pri promeni rute
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setDropdownOpen(false)
    router.push('/')
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')

  const userInitial = session?.user?.email?.[0]?.toUpperCase() ?? '?'
  const userDisplayName =
    session?.user?.user_metadata?.full_name ??
    session?.user?.user_metadata?.name ??
    session?.user?.email?.split('@')[0] ??
    ''

  return (
    <header
      className={`border-b border-[#EBEBEB] sticky top-0 z-50 transition-[background-color,backdrop-filter] duration-150 ${
        scrolled ? 'bg-white/95 backdrop-blur-sm' : 'bg-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link href="/" className="flex-shrink-0">
            <Image
              src="/moto-oglasi.svg"
              alt="motooglasi.rs"
              width={160}
              height={36}
              priority
            />
          </Link>

          {/* Desktop navigacija */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className={`px-3 py-2 text-[14px] font-medium rounded transition-colors ${
                  isActive(href)
                    ? 'text-[#E86517]'
                    : 'text-[#1A1A1A] hover:text-[#E86517]'
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>

          {/* Desna strana */}
          <div className="flex items-center gap-2">

            {/* Postavi oglas — skriveno na xs */}
            <Link
              href="/postavi-oglas"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[#E86517] hover:bg-[#C4530E] text-white transition-colors"
            >
              <Plus size={16} strokeWidth={2.5} />
              Postavi oglas
            </Link>

            {/* Auth section */}
            {session ? (
              <>
                {/* Ikona poruka sa badge-om */}
                <Link
                  href="/poruke"
                  className="relative p-1.5 rounded-lg text-[#717171] hover:text-[#E86517] transition-colors"
                  aria-label="Poruke"
                >
                  <MessageCircle size={20} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 flex items-center justify-center rounded-full bg-[#E86517] text-white text-[9px] font-bold px-0.5 leading-none">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                {/* Avatar dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setDropdownOpen((o) => !o)}
                    className="flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E86517] rounded-lg px-1 py-1"
                    aria-expanded={dropdownOpen}
                    aria-haspopup="true"
                    aria-label="Korisnički meni"
                  >
                    <span className="w-8 h-8 rounded-full bg-[#E86517] flex items-center justify-center text-sm font-bold text-white select-none">
                      {userInitial}
                    </span>
                    {userDisplayName && (
                      <span className="hidden md:block text-[14px] font-medium text-[#1A1A1A] max-w-[120px] truncate">
                        {userDisplayName}
                      </span>
                    )}
                    <ChevronDown
                      size={15}
                      className={`text-[#717171] transition-transform duration-150 ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg py-1 text-[#1A1A1A] z-50 border border-[#EBEBEB] shadow-lg">
                      <Link
                        href="/moj-nalog"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-[#1A1A1A] hover:bg-[#F7F7F7] transition-colors"
                      >
                        Moj nalog
                      </Link>
                      <Link
                        href="/moji-oglasi"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-[#1A1A1A] hover:bg-[#F7F7F7] transition-colors"
                      >
                        Moji oglasi
                      </Link>
                      <Link
                        href="/poruke"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center justify-between px-4 py-2 text-sm text-[#1A1A1A] hover:bg-[#F7F7F7] transition-colors"
                      >
                        <span>Poruke</span>
                        {unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#E86517] text-white text-[10px] font-bold leading-none">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </Link>
                      <hr className="my-1 border-[#EBEBEB]" />
                      <button
                        onClick={handleSignOut}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-[#F7F7F7] transition-colors"
                      >
                        Odjava
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/prijava"
                  className="px-4 py-2 text-[14px] font-medium border border-[#EBEBEB] rounded-lg text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
                >
                  Prijavi se
                </Link>
                <Link
                  href="/registracija"
                  className="px-4 py-2 text-[14px] font-medium rounded-lg bg-[#E86517] hover:bg-[#C4530E] text-white transition-colors"
                >
                  Registruj se
                </Link>
              </div>
            )}

            {/* Hamburger */}
            <button
              className="lg:hidden p-2 text-[#1A1A1A] hover:text-[#E86517] transition-colors"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? 'Zatvori meni' : 'Otvori meni'}
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobilni drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#EBEBEB] bg-white">
          <nav className="px-4 py-3 flex flex-col gap-0.5">
            {NAV_LINKS.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className={`px-3 py-2.5 text-[14px] font-medium rounded-lg transition-colors ${
                  isActive(href)
                    ? 'text-[#E86517] bg-[#F7F7F7]'
                    : 'text-[#1A1A1A] hover:text-[#E86517] hover:bg-[#F7F7F7]'
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="px-4 pt-2 pb-4 flex flex-col gap-2 border-t border-[#EBEBEB]">
            <Link
              href="/postavi-oglas"
              className="flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#E86517] hover:bg-[#C4530E] text-white transition-colors"
            >
              <Plus size={16} strokeWidth={2.5} />
              Postavi oglas
            </Link>

            {session && (
              <Link
                href="/poruke"
                className="flex items-center justify-between px-4 py-2.5 text-[14px] font-medium rounded-lg border border-[#EBEBEB] text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
              >
                <span>Poruke</span>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#E86517] text-white text-[10px] font-bold leading-none">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
            )}

            {!session && (
              <div className="flex gap-2">
                <Link
                  href="/prijava"
                  className="flex-1 flex items-center justify-center px-3 py-2 text-sm font-medium border border-[#EBEBEB] rounded-lg text-[#1A1A1A] hover:border-[#1A1A1A] transition-colors"
                >
                  Prijavi se
                </Link>
                <Link
                  href="/registracija"
                  className="flex-1 flex items-center justify-center px-3 py-2 text-sm font-medium rounded-lg bg-[#E86517] hover:bg-[#C4530E] text-white transition-colors"
                >
                  Registruj se
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
