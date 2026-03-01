'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { MessageCircle, Loader2 } from 'lucide-react'
import { useSupabase } from '@/components/providers/SupabaseProvider'

// ─── Tipovi ────────────────────────────────────────────────────────────────────

type RawMessage = {
  id: number
  content: string
  is_read: boolean
  sender_id: string
  created_at: string
}

type ConversationRow = {
  id: number
  listing_id: number
  buyer_id: string
  seller_id: string
  updated_at: string
  listings: {
    title: string
    slug: string
    listing_images: { url: string; is_primary: boolean }[]
  }
  buyer: { display_name: string } | null
  seller: { display_name: string } | null
  messages: RawMessage[]
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()

  if (sameDay) {
    return date.toLocaleTimeString('sr-RS', { hour: '2-digit', minute: '2-digit' })
  }
  const diffMs = now.getTime() - date.getTime()
  const diffDays = diffMs / (1000 * 60 * 60 * 24)
  if (diffDays < 7) {
    return date.toLocaleDateString('sr-RS', { weekday: 'short' })
  }
  return date.toLocaleDateString('sr-RS', { day: '2-digit', month: '2-digit' })
}

// ─── ConversationItem komponenta ───────────────────────────────────────────────

function ConversationItem({
  conv,
  userId,
  isActive,
  onClick,
}: {
  conv: ConversationRow
  userId: string
  isActive: boolean
  onClick: () => void
}) {
  const otherPerson = conv.buyer_id === userId ? conv.seller : conv.buyer
  const images = conv.listings.listing_images ?? []
  const primaryImage = images.find((i) => i.is_primary) ?? images[0] ?? null

  const sortedMsgs = [...conv.messages].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )
  const lastMsg = sortedMsgs[0] ?? null
  const unread = conv.messages.filter((m) => !m.is_read && m.sender_id !== userId).length

  const lastMsgText = lastMsg
    ? lastMsg.content.length > 50
      ? lastMsg.content.slice(0, 50) + '…'
      : lastMsg.content
    : 'Nema poruka'

  return (
    <button
      onClick={onClick}
      className={`w-full text-left flex gap-3 px-4 py-3 border-b border-gray-100 transition-colors ${
        isActive
          ? 'bg-primary/5 border-l-[3px] border-l-primary'
          : 'border-l-[3px] border-l-transparent hover:bg-gray-50'
      }`}
    >
      {/* Naslovna slika oglasa */}
      <div className="relative w-14 h-14 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
        {primaryImage ? (
          <Image
            src={primaryImage.url}
            alt={conv.listings.title}
            fill
            className="object-cover"
            sizes="56px"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <MessageCircle size={18} className="text-gray-300" />
          </div>
        )}
      </div>

      {/* Tekst */}
      <div className="flex-1 min-w-0">
        {/* Red 1: ime sagovornika + vreme + badge */}
        <div className="flex items-baseline justify-between gap-1">
          <span
            className={`text-sm truncate ${
              unread > 0 ? 'font-bold text-dark' : 'font-semibold text-dark'
            }`}
          >
            {otherPerson?.display_name ?? 'Korisnik'}
          </span>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {lastMsg && (
              <span className="text-[11px] text-gray-400 whitespace-nowrap">
                {formatTime(lastMsg.created_at)}
              </span>
            )}
            {unread > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-bold leading-none">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </div>
        </div>

        {/* Red 2: naziv oglasa */}
        <p className="text-xs text-gray-400 truncate mt-0.5">{conv.listings.title}</p>

        {/* Red 3: poslednja poruka */}
        <p
          className={`text-xs mt-0.5 truncate ${
            unread > 0 ? 'font-semibold text-gray-700' : 'text-gray-400'
          }`}
        >
          {lastMsgText}
        </p>
      </div>
    </button>
  )
}

// ─── Glavna stranica ───────────────────────────────────────────────────────────

export default function PorukePage() {
  const { supabase, session } = useSupabase()
  const [conversations, setConversations] = useState<ConversationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [activeId, setActiveId] = useState<number | null>(null)

  const userId = session?.user?.id

  useEffect(() => {
    if (!userId) return

    async function load() {
      const { data } = await supabase
        .from('conversations')
        .select(`
          id,
          listing_id,
          buyer_id,
          seller_id,
          updated_at,
          listings!listing_id(
            title,
            slug,
            listing_images(url, is_primary)
          ),
          buyer:profiles!buyer_id(display_name),
          seller:profiles!seller_id(display_name),
          messages(id, content, is_read, sender_id, created_at)
        `)
        .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
        .order('updated_at', { ascending: false })

      if (data) setConversations(data as unknown as ConversationRow[])
      setLoading(false)
    }

    load()
  }, [userId, supabase])

  // Na mobilnom: lista se prikazuje dok nema aktivnog razgovora
  const showList = activeId === null

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50">
      <div className="max-w-6xl mx-auto px-0 sm:px-4 lg:px-8 py-0 sm:py-8">
        <div
          className="bg-white sm:rounded-xl sm:shadow-sm overflow-hidden flex"
          style={{ minHeight: 'calc(100vh - 8rem)' }}
        >
          {/* ── Leva kolona — lista razgovora ─────────────────────────── */}
          <div
            className={`w-full md:w-[340px] lg:w-[380px] flex-shrink-0 border-r border-gray-200 flex flex-col ${
              showList ? 'flex' : 'hidden md:flex'
            }`}
          >
            {/* Header liste */}
            <div className="px-4 py-4 border-b border-gray-200 flex-shrink-0">
              <h1 className="text-lg font-bold text-dark">Poruke</h1>
            </div>

            {/* Sadržaj liste */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 size={24} className="animate-spin text-gray-300" />
                </div>
              ) : conversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
                  <MessageCircle size={44} className="text-gray-200 mb-3" />
                  <p className="text-sm font-medium text-gray-500">Nemate razgovora</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Pošaljite poruku prodavcu sa stranice oglasa.
                  </p>
                </div>
              ) : (
                conversations.map((conv) => (
                  <ConversationItem
                    key={conv.id}
                    conv={conv}
                    userId={userId!}
                    isActive={conv.id === activeId}
                    onClick={() => setActiveId(conv.id)}
                  />
                ))
              )}
            </div>
          </div>

          {/* ── Desna kolona — placeholder (deo B) ───────────────────── */}
          <div
            className={`flex-1 items-center justify-center ${
              showList ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="text-center select-none">
              <MessageCircle size={52} className="text-gray-100 mx-auto mb-3" />
              <p className="text-sm text-gray-400">Odaberite razgovor</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
