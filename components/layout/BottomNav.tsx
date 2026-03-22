'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { House, Search, Plus, MapPin, User, MessageCircle } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

type NavItem = {
  label: string
  href: string
  icon: typeof House
  highlight?: boolean
}

export default function BottomNav() {
  const { session, supabase } = useSupabase()
  const pathname = usePathname()
  const [unreadCount, setUnreadCount] = useState(0)

  // Fetch unread message count for logged-in users
  useEffect(() => {
    if (!session?.user) return

    const userId = session.user.id

    async function fetchUnread() {
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', userId)
        .eq('is_read', false)

      setUnreadCount(count ?? 0)
    }

    fetchUnread()

    // Realtime subscription for new messages
    const channel = supabase
      .channel('bottomnav-unread')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${userId}`,
        },
        () => fetchUnread()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [session?.user, supabase])

  const loggedOutItems: NavItem[] = [
    { label: 'Početna', href: '/', icon: House },
    { label: 'Oglasi', href: '/motocikli', icon: Search },
    { label: 'Postavi oglas', href: '/prijava', icon: Plus, highlight: true },
    { label: 'Adresar', href: '/adresar', icon: MapPin },
    { label: 'Prijavi se', href: '/prijava', icon: User },
  ]

  const loggedInItems: NavItem[] = [
    { label: 'Početna', href: '/', icon: House },
    { label: 'Oglasi', href: '/motocikli', icon: Search },
    { label: 'Postavi oglas', href: '/postavi-oglas', icon: Plus, highlight: true },
    { label: 'Poruke', href: '/poruke', icon: MessageCircle },
    { label: 'Profil', href: '/moj-nalog', icon: User },
  ]

  const items = session ? loggedInItems : loggedOutItems

  function isActive(href: string) {
    if (href === '/') return pathname === '/'
    return pathname.startsWith(href)
  }

  return (
    <nav className="block md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.05)] pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around h-16">
        {items.map((item) => {
          const active = isActive(item.href)
          const Icon = item.icon

          if (item.highlight) {
            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex flex-col items-center justify-center -mt-4"
              >
                <span className="flex items-center justify-center w-12 h-12 bg-primary rounded-full shadow-md">
                  <Icon size={24} className="text-white" strokeWidth={2.5} />
                </span>
                <span className="text-[10px] mt-0.5 text-gray-400">
                  {item.label}
                </span>
              </Link>
            )
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              className="flex flex-col items-center justify-center gap-0.5 relative"
            >
              <Icon
                size={22}
                className={active ? 'text-primary' : 'text-gray-400'}
                strokeWidth={active ? 2.2 : 1.8}
              />
              {/* Unread badge for messages */}
              {item.label === 'Poruke' && unreadCount > 0 && (
                <span className="absolute -top-1 right-0 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full px-1">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
              <span
                className={`text-[10px] ${active ? 'text-primary font-medium' : 'text-gray-400'}`}
              >
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
