'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendWelcomeEmail, sendNewMessageEmail } from '@/lib/email/send'

/**
 * Šalje welcome email nakon završenog onboardinga.
 * Poziva se iz onboarding stranice nakon uspešnog update-a profila.
 */
export async function sendWelcome() {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user?.email) return { success: false }

    const { data: profile } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .single()

    const displayName = profile?.display_name || 'Korisniče'
    await sendWelcomeEmail(user.email, displayName)
    return { success: true }
  } catch {
    return { success: false }
  }
}

/**
 * Šalje email notifikaciju o novoj poruci.
 * Šalje se SAMO ako primalac ima nepročitanu poruku stariju od 4h
 * (znači da već duže vreme nije aktivan u razgovoru).
 */
export async function notifyNewMessage(conversationId: number, senderId: string) {
  try {
    const admin = createAdminClient()

    // Dohvati razgovor sa listing podacima
    const { data: conv } = await admin
      .from('conversations')
      .select('buyer_id, seller_id, listings!listing_id(title)')
      .eq('id', conversationId)
      .single()

    if (!conv) return { success: false }

    // Odredi primaoca (drugi korisnik u razgovoru)
    const receiverId = conv.buyer_id === senderId ? conv.seller_id : conv.buyer_id

    // Proveri prethodne nepročitane poruke od pošiljaoca u ovom razgovoru
    // (ne računajući poruku koja je upravo poslata)
    const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()

    const { data: priorUnread } = await admin
      .from('messages')
      .select('id, created_at')
      .eq('conversation_id', conversationId)
      .eq('sender_id', senderId)
      .eq('is_read', false)
      .lt('created_at', new Date(Date.now() - 5000).toISOString()) // isključi upravo poslatu
      .order('created_at', { ascending: true })
      .limit(1)

    if (priorUnread && priorUnread.length > 0) {
      const oldest = priorUnread[0]
      // Postoji starija nepročitana poruka — primalac već nije pročitao
      // Šalji email samo ako je ta poruka starija od 4h (ponovi notifikaciju)
      if (oldest.created_at > fourHoursAgo) {
        return { success: true, skipped: true }
      }
    }

    // Dohvati email primaoca i ime pošiljaoca
    const { data: sender } = await admin
      .from('profiles')
      .select('display_name')
      .eq('id', senderId)
      .single()

    const { data: authUser } = await admin.auth.admin.getUserById(receiverId)
    const receiverEmail = authUser?.user?.email
    if (!receiverEmail) return { success: false }

    const senderName = sender?.display_name || 'Korisnik'
    const listingData = conv.listings as unknown as { title: string }
    const listingTitle = listingData?.title || 'Oglas'

    await sendNewMessageEmail(receiverEmail, senderName, listingTitle, conversationId)
    return { success: true }
  } catch {
    return { success: false }
  }
}
