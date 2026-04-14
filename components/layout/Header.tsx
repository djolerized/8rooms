'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { CategoryIcon } from '@/lib/category-icons'
import { HEADER_PROMO_SLOTS } from '@/lib/constants'
import { usePathname, useRouter } from 'next/navigation'
import {
  Menu, X, ChevronDown, MessageCircle, Plus, Bell, MapPin, Newspaper, Users
} from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

const CATEGORIES = [
  { label: 'Motocikli', href: '/motocikli', slug: 'motocikli' },
  { label: 'Skuteri', href: '/skuteri', slug: 'skuteri' },
  { label: 'Kvadovi', href: '/kvadovi', slug: 'kvadovi' },
  { label: 'Električna vozila', href: '/elektricna-vozila', slug: 'elektricna-vozila' },
  { label: 'Kacige', href: '/kacige', slug: 'kacige' },
  { label: 'Odeća', href: '/odeca', slug: 'odeca' },
  { label: 'Obuća', href: '/obuca', slug: 'obuca' },
  { label: 'Gume', href: '/gume', slug: 'gume' },
  { label: 'Delovi', href: '/delovi', slug: 'delovi' },
  { label: 'Oprema', href: '/oprema', slug: 'oprema' },
]

export default function Header() {
  const { session, supabase } = useSupabase()
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const [mobileCatOpen, setMobileCatOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const [notifCount, setNotifCount] = useState(0)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<{id:number;type:string;title:string;message:string|null;link:string|null;is_read:boolean;created_at:string}[]>([])
  const [hasClaimedProfile, setHasClaimedProfile] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const catRef = useRef<HTMLDivElement>(null)

  // Backdrop-blur samo kad je korisnik skrolovao
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Proveri da li korisnik ima claimed adresar profil
  useEffect(() => {
    const userId = session?.user?.id
    if (!userId) { setHasClaimedProfile(false); return }
    let cancelled = false
    async function check() {
      const { data } = await supabase
        .from('directory_listings')
        .select('id')
        .eq('claimed_by', userId)
        .eq('is_active', true)
        .limit(1)
      if (!cancelled) setHasClaimedProfile((data?.length ?? 0) > 0)
    }
    check()
    return () => { cancelled = true }
  }, [session?.user?.id, supabase])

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

  // Badge — broj nepročitanih obaveštenja + realtime
  useEffect(() => {
    const userId = session?.user?.id
    if (!userId) {
      setNotifCount(0)
      setNotifications([])
      return
    }

    let cancelled = false

    async function fetchNotifCount() {
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false)
      if (!cancelled) setNotifCount(count ?? 0)
    }

    fetchNotifCount()

    const channel = supabase
      .channel('header-notif')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, fetchNotifCount)
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [session?.user?.id, supabase])

  // Otvori notification dropdown — učitaj poslednjih 5
  const openNotifDropdown = async () => {
    const wasOpen = notifOpen
    setNotifOpen((o) => !o)
    if (wasOpen) return

    const userId = session?.user?.id
    if (!userId) return

    const { data } = await supabase
      .from('notifications')
      .select('id, type, title, message, link, is_read, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5)

    if (data) {
      setNotifications(data)
      // Označi prikazana kao pročitana
      const unreadIds = data.filter((n) => !n.is_read).map((n) => n.id)
      if (unreadIds.length) {
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .in('id', unreadIds)
        setNotifCount((prev) => Math.max(0, prev - unreadIds.length))
      }
    }
  }

  // Zatvori dropdown klikom van njega
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
      if (catRef.current && !catRef.current.contains(e.target as Node)) {
        setCatOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Zatvori mobilni meni pri promeni rute
  useEffect(() => {
    setMobileOpen(false)
    setCatOpen(false)
  }, [pathname])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setDropdownOpen(false)
    router.push('/')
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')

  const isCategoryActive = CATEGORIES.some(({ href }) => isActive(href))

  const userInitial = session?.user?.email?.[0]?.toUpperCase() ?? '?'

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
          <nav className="hidden lg:flex items-center gap-1 ml-8">
            {/* Kategorije oglasa dropdown */}
            <div className="relative" ref={catRef}>
              <button
                onClick={() => setCatOpen((o) => !o)}
                className={`flex items-center gap-1 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors ${
                  catOpen || isCategoryActive
                    ? 'text-[#E86517]'
                    : 'text-[#1A1A1A] hover:text-[#E86517]'
                }`}
              >
                Kategorije oglasa
                <ChevronDown
                  size={15}
                  className={`transition-transform duration-150 ${catOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {catOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-[540px] bg-white rounded-xl shadow-lg border border-[#EBEBEB] p-5 z-50">
                  <div className="grid grid-cols-3 gap-1">
                    {CATEGORIES.map(({ label, href, slug }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setCatOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                          isActive(href)
                            ? 'text-[#E86517] bg-[#FEF3EC]'
                            : 'text-[#1A1A1A] hover:bg-[#F7F7F7] hover:text-[#E86517]'
                        }`}
                      >
                        <CategoryIcon slug={slug} size={32} active={isActive(href)} className={isActive(href) ? 'text-[#E86517]' : ''} />
                        <span className="text-[14px] font-medium">{label}</span>
                      </Link>
                    ))}
                    {HEADER_PROMO_SLOTS.map(({ label, href }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setCatOpen(false)}
                        className="flex items-center justify-center px-3 py-2.5 rounded-xl bg-[#E86517] hover:bg-[#C4530E] text-white text-[14px] font-medium transition-colors"
                      >
                        {label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Adresar link */}
            <Link
              href="/adresar"
              className={`flex items-center gap-1.5 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors ${
                isActive('/adresar')
                  ? 'text-[#E86517]'
                  : 'text-[#1A1A1A] hover:text-[#E86517]'
              }`}
            >
              <MapPin size={16} strokeWidth={1.8} />
              Adresar
            </Link>

            {/* Motozin link */}
            <Link
              href="/motozin"
              className={`flex items-center gap-1.5 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors ${
                isActive('/motozin')
                  ? 'text-[#E86517]'
                  : 'text-[#1A1A1A] hover:text-[#E86517]'
              }`}
            >
              <Newspaper size={16} strokeWidth={1.8} />
              Motozin
            </Link>

            {/* Throttle Tribe link */}
            <Link
              href="/throttle-tribe"
              className={`flex items-center gap-1.5 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors ${
                isActive('/throttle-tribe')
                  ? 'text-[#E86517]'
                  : 'text-[#1A1A1A] hover:text-[#E86517]'
              }`}
            >
              <Users size={16} strokeWidth={1.8} />
              Throttle Tribe
            </Link>
          </nav>

          {/* Spacer */}
          <div className="flex-1" />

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

                {/* Notification bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={openNotifDropdown}
                    className="relative p-1.5 rounded-lg text-[#717171] hover:text-[#E86517] transition-colors"
                    aria-label="Obaveštenja"
                  >
                    <Bell size={20} />
                    {notifCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 flex items-center justify-center rounded-full bg-red-500 text-white text-[9px] font-bold px-0.5 leading-none">
                        {notifCount > 99 ? '99+' : notifCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg py-1 text-[#1A1A1A] z-50 border border-[#EBEBEB] shadow-lg">
                      <div className="px-4 py-2 border-b border-[#EBEBEB]">
                        <h3 className="text-sm font-semibold">Obaveštenja</h3>
                      </div>
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-sm text-gray-400 text-center">Nemate obaveštenja</p>
                      ) : (
                        <div className="max-h-72 overflow-y-auto">
                          {notifications.map((n) => (
                            <div key={n.id} className="px-4 py-3 hover:bg-[#F7F7F7] transition-colors border-b border-[#EBEBEB] last:border-b-0">
                              <p className="text-sm font-medium text-[#1A1A1A] line-clamp-1">{n.title}</p>
                              {n.message && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>}
                              <p className="text-[10px] text-gray-400 mt-1">
                                {new Date(n.created_at).toLocaleDateString('sr-Latn-RS', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="border-t border-[#EBEBEB]">
                        <Link
                          href="/moj-nalog?tab=obavestenja"
                          onClick={() => setNotifOpen(false)}
                          className="block px-4 py-2.5 text-xs font-medium text-[#E86517] hover:bg-[#F7F7F7] text-center transition-colors"
                        >
                          Vidi sva obaveštenja
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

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
                        href="/moj-nalog"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-[#1A1A1A] hover:bg-[#F7F7F7] transition-colors"
                      >
                        Moji oglasi
                      </Link>
                      {hasClaimedProfile && (
                        <Link
                          href="/adresar/moj-profil"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-[#1A1A1A] hover:bg-[#F7F7F7] transition-colors"
                        >
                          <MapPin size={14} />
                          Moj adresar profil
                        </Link>
                      )}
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
            {/* Kategorije oglasa — collapsible */}
            <button
              onClick={() => setMobileCatOpen((o) => !o)}
              className={`flex items-center justify-between px-3 py-2.5 text-[14px] font-medium rounded-lg transition-colors ${
                isCategoryActive
                  ? 'text-[#E86517] bg-[#F7F7F7]'
                  : 'text-[#1A1A1A] hover:text-[#E86517] hover:bg-[#F7F7F7]'
              }`}
            >
              Kategorije oglasa
              <ChevronDown
                size={15}
                className={`transition-transform duration-150 ${mobileCatOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {mobileCatOpen && (
              <div className="ml-2 flex flex-col gap-0.5">
                {CATEGORIES.map(({ label, href, slug }) => (
                  <Link
                    key={href}
                    href={href}
                    className={`flex items-center gap-2.5 px-3 py-2 text-[14px] font-medium rounded-lg transition-colors ${
                      isActive(href)
                        ? 'text-[#E86517] bg-[#FEF3EC]'
                        : 'text-[#1A1A1A] hover:text-[#E86517] hover:bg-[#F7F7F7]'
                    }`}
                  >
                    <CategoryIcon slug={slug} size={32} active={isActive(href)} className={isActive(href) ? 'text-[#E86517]' : ''} />
                    {label}
                  </Link>
                ))}
              </div>
            )}

            {/* Adresar link */}
            <Link
              href="/adresar"
              className={`flex items-center gap-2.5 px-3 py-2.5 text-[14px] font-medium rounded-lg transition-colors ${
                isActive('/adresar')
                  ? 'text-[#E86517] bg-[#F7F7F7]'
                  : 'text-[#1A1A1A] hover:text-[#E86517] hover:bg-[#F7F7F7]'
              }`}
            >
              <MapPin size={16} strokeWidth={1.8} />
              Adresar
            </Link>

            {/* Motozin link */}
            <Link
              href="/motozin"
              className={`flex items-center gap-2.5 px-3 py-2.5 text-[14px] font-medium rounded-lg transition-colors ${
                isActive('/motozin')
                  ? 'text-[#E86517] bg-[#F7F7F7]'
                  : 'text-[#1A1A1A] hover:text-[#E86517] hover:bg-[#F7F7F7]'
              }`}
            >
              <Newspaper size={16} strokeWidth={1.8} />
              Motozin
            </Link>

            {/* Throttle Tribe link */}
            <Link
              href="/throttle-tribe"
              className={`flex items-center gap-2.5 px-3 py-2.5 text-[14px] font-medium rounded-lg transition-colors ${
                isActive('/throttle-tribe')
                  ? 'text-[#E86517] bg-[#F7F7F7]'
                  : 'text-[#1A1A1A] hover:text-[#E86517] hover:bg-[#F7F7F7]'
              }`}
            >
              <Users size={16} strokeWidth={1.8} />
              Throttle Tribe
            </Link>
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
