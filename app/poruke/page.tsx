'use client'

import { useState, useEffect, useRef, useCallback, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { MessageCircle, Loader2, ArrowLeft, Send } from 'lucide-react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { useSupabase } from '@/components/providers/SupabaseProvider'
import { notifyNewMessage } from '@/app/actions/email'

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
  } | null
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

function formatChatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('sr-RS', { hour: '2-digit', minute: '2-digit' })
}

// ─── ConversationItem ──────────────────────────────────────────────────────────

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
  const images = conv.listings?.listing_images ?? []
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
            alt={conv.listings?.title ?? 'Oglas'}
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

        <p className="text-xs text-gray-400 truncate mt-0.5">{conv.listings?.title ?? 'Oglas obrisan'}</p>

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

// ─── ChatPanel ─────────────────────────────────────────────────────────────────

function ChatPanel({
  conversationId,
  userId,
  supabase,
  otherName,
  listingTitle,
  onBack,
  onRefresh,
}: {
  conversationId: number
  userId: string
  supabase: SupabaseClient
  otherName: string
  listingTitle: string
  onBack: () => void
  onRefresh: () => void
}) {
  const [messages, setMessages] = useState<RawMessage[]>([])
  const [loadingMsgs, setLoadingMsgs] = useState(true)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Učitaj poruke
  useEffect(() => {
    setLoadingMsgs(true)
    setMessages([])

    supabase
      .from('messages')
      .select('id, content, sender_id, is_read, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setMessages(data as RawMessage[])
        setLoadingMsgs(false)
      })
  }, [conversationId, supabase])

  // Označi sve nepročitane kao pročitane kad se otvori razgovor
  useEffect(() => {
    supabase
      .from('messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .eq('is_read', false)
      .neq('sender_id', userId)
      .then(() => onRefresh())
  }, [conversationId, userId, supabase, onRefresh])

  // Supabase Realtime — pretplata na nove poruke u ovom razgovoru
  useEffect(() => {
    const channel = supabase
      .channel(`chat-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const newMsg = payload.new as RawMessage
          setMessages((prev) => {
            // Zaobiđi duplikate (poruka već ubačena optimistički)
            if (prev.some((m) => m.id === newMsg.id)) return prev
            return [...prev, newMsg]
          })
          // Automatski označi kao pročitano ako je od drugog korisnika
          if (newMsg.sender_id !== userId) {
            supabase
              .from('messages')
              .update({ is_read: true })
              .eq('id', newMsg.id)
              .then(() => onRefresh())
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId, userId, supabase, onRefresh])

  // Auto-scroll na poslednju poruku
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Fokusiraj input kad se otvori razgovor
  useEffect(() => {
    inputRef.current?.focus()
  }, [conversationId])

  // Pošalji poruku
  async function handleSend() {
    if (!text.trim() || sending) return

    const content = text.trim()
    setText('')
    setSending(true)

    // Optimistički prikaz — privremeni negativni ID
    const tempId = -Date.now()
    const tempMsg: RawMessage = {
      id: tempId,
      content,
      sender_id: userId,
      is_read: false,
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, tempMsg])

    const { data: newMsg } = await supabase
      .from('messages')
      .insert({ conversation_id: conversationId, sender_id: userId, content })
      .select('id, content, sender_id, is_read, created_at')
      .single()

    // Zameni privremenu poruku sa stvarnom (RT će preskoćiti jer ID već postoji)
    if (newMsg) {
      setMessages((prev) => prev.map((m) => (m.id === tempId ? (newMsg as RawMessage) : m)))
    }

    // Ažuriraj updated_at razgovora da se lista sortira ispravno
    await supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId)

    // Email notifikacija primaocu (fire-and-forget, samo ako ima nepročitanih > 4h)
    notifyNewMessage(conversationId, userId)

    setSending(false)
    inputRef.current?.focus()
  }

  return (
    <div className="flex flex-col h-full">
      {/* Chat header */}
      <div className="px-4 py-3 border-b border-gray-200 flex items-center gap-3 flex-shrink-0">
        <button
          onClick={onBack}
          className="md:hidden flex-shrink-0 p-1.5 -ml-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
          aria-label="Nazad na listu"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-dark truncate">{otherName}</h2>
          <p className="text-xs text-gray-400 truncate">{listingTitle}</p>
        </div>
      </div>

      {/* Lista poruka */}
      <div className="flex-1 overflow-y-auto min-h-0 px-4 py-4 flex flex-col gap-2">
        {loadingMsgs ? (
          <div className="flex items-center justify-center flex-1 py-12">
            <Loader2 size={24} className="animate-spin text-gray-300" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center flex-1 py-12">
            <p className="text-sm text-gray-400">Započnite razgovor</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender_id === userId
            return (
              <div
                key={msg.id}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-snug ${
                    isMine
                      ? 'bg-primary text-white rounded-br-sm'
                      : 'bg-gray-100 text-dark rounded-bl-sm'
                  }`}
                >
                  <p className="break-words">{msg.content}</p>
                  <p
                    className={`text-[10px] mt-1 text-right ${
                      isMine ? 'text-white/60' : 'text-gray-400'
                    }`}
                  >
                    {formatChatTime(msg.created_at)}
                  </p>
                </div>
              </div>
            )
          })
        )}
        {/* Anchor za auto-scroll */}
        <div ref={bottomRef} />
      </div>

      {/* Input za slanje */}
      <div className="px-4 py-3 border-t border-gray-200 flex gap-2 items-center flex-shrink-0">
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSend()
            }
          }}
          placeholder="Napišite poruku..."
          className="flex-1 px-4 py-2.5 text-sm border border-gray-200 rounded-full bg-gray-50 focus:outline-none focus:border-primary focus:bg-white transition-colors"
          autoComplete="off"
        />
        <button
          onClick={handleSend}
          disabled={!text.trim() || sending}
          className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-primary text-white hover:bg-primary-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Pošalji"
        >
          {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        </button>
      </div>
    </div>
  )
}

// ─── Glavna stranica ───────────────────────────────────────────────────────────

function PorukePage() {
  const { supabase, session } = useSupabase()
  const searchParams = useSearchParams()
  const [conversations, setConversations] = useState<ConversationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [activeId, setActiveId] = useState<number | null>(() => {
    const conv = searchParams.get('conv')
    return conv ? Number(conv) : null
  })

  const userId = session?.user?.id

  const loadConversations = useCallback(async () => {
    if (!userId) return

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
  }, [userId, supabase])

  // Inicijalno učitavanje
  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  // RT: osvežavaj listu kad se razgovor ažurira (nova poruka od drugog korisnika)
  useEffect(() => {
    if (!userId) return

    const channel = supabase
      .channel('conversations-rt')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'conversations' },
        () => loadConversations()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, supabase, loadConversations])

  const activeConv = conversations.find((c) => c.id === activeId) ?? null
  // Na mobilnom: lista vidljiva samo ako nema aktivnog razgovora
  const showList = activeId === null

  const getOtherName = (conv: ConversationRow) =>
    (conv.buyer_id === userId ? conv.seller : conv.buyer)?.display_name ?? 'Korisnik'

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50">
      <div className="max-w-6xl mx-auto px-0 sm:px-4 lg:px-8 py-0 sm:py-8">
        {/* Kartica sa fiksnom visinom — potrebno da bi scroll u chat-u radio */}
        <div
          className="bg-white sm:rounded-xl sm:shadow-sm overflow-hidden flex h-[calc(100vh-4rem)] sm:h-[calc(100vh-8rem)]"
        >
          {/* ── Leva kolona — lista razgovora ─────────────────────────── */}
          <div
            className={`w-full md:w-[340px] lg:w-[380px] flex-shrink-0 border-r border-gray-200 flex flex-col min-h-0 ${
              showList ? 'flex' : 'hidden md:flex'
            }`}
          >
            {/* Header liste */}
            <div className="px-4 py-4 border-b border-gray-200 flex-shrink-0">
              <h1 className="text-lg font-bold text-dark">Poruke</h1>
            </div>

            {/* Scroll lista razgovora */}
            <div className="flex-1 overflow-y-auto min-h-0">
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

          {/* ── Desna kolona — chat panel ili prazno stanje ───────────── */}
          <div
            className={`flex-1 flex flex-col min-h-0 ${showList ? 'hidden md:flex' : 'flex'}`}
          >
            {activeId && activeConv && userId ? (
              // key={activeId} forsirano remountuje ChatPanel pri promeni razgovora
              <ChatPanel
                key={activeId}
                conversationId={activeId}
                userId={userId}
                supabase={supabase}
                otherName={getOtherName(activeConv)}
                listingTitle={activeConv.listings?.title ?? 'Oglas obrisan'}
                onBack={() => setActiveId(null)}
                onRefresh={loadConversations}
              />
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center select-none">
                  <MessageCircle size={52} className="text-gray-100 mx-auto mb-3" />
                  <p className="text-sm text-gray-400">Odaberite razgovor</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense>
      <PorukePage />
    </Suspense>
  )
}
