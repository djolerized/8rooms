import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { resend, EMAIL_FROM } from '@/lib/email/resend'
import ListingExpiringEmail from '@/emails/listing-expiring'
import { createNotification } from '@/lib/notifications'

export const dynamic = 'force-dynamic'

const LISTING_DAYS = [7, 3, 1]
const PROMOTION_DAYS = [5, 3, 1]

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  let totalSent = 0
  let notificationsCreated = 0

  // ─── 1. Oglasi koji ističu ──────────────────────────────────────────────────

  for (const days of LISTING_DAYS) {
    const { data: listings, error } = await supabase
      .from('listings')
      .select(`
        id, title, slug, user_id,
        category:categories(slug)
      `)
      .eq('status', 'active')
      .gte('expires_at', new Date(Date.now() + (days * 24 - 1) * 3600000).toISOString())
      .lte('expires_at', new Date(Date.now() + (days * 24 + 1) * 3600000).toISOString())

    if (error) {
      console.error(`Error fetching listings expiring in ${days} days:`, error.message)
      continue
    }

    if (!listings || listings.length === 0) continue

    for (const listing of listings) {
      // Kreiraj notifikaciju u bazi
      await createNotification(supabase, {
        user_id: listing.user_id,
        type: 'listing_expiring',
        title: 'Oglas ističe uskoro',
        message: `Vaš oglas "${listing.title}" ističe za ${days === 1 ? '1 dan' : `${days} dana`}.`,
        link: `/oglas/${listing.slug}`,
        listing_id: listing.id,
      })
      notificationsCreated++

      // Pošalji email
      const { data: userData } = await supabase.auth.admin.getUserById(listing.user_id)
      const email = userData.user?.email
      if (!email) continue

      const listingUrl = `https://motooglasi.rs/oglas/${listing.slug}`
      const renewUrl = `https://motooglasi.rs/moj-nalog/oglasi/${listing.slug}/obnovi`

      try {
        await resend.emails.send({
          from: EMAIL_FROM,
          to: email,
          subject: `Vaš oglas "${listing.title}" ističe za ${days === 1 ? '1 dan' : `${days} dana`} — motooglasi.rs`,
          react: ListingExpiringEmail({
            listingTitle: listing.title,
            daysLeft: days,
            renewUrl,
            listingUrl,
          }),
        })
        totalSent++
      } catch (err) {
        console.error(`Failed to send expiring email for listing ${listing.id}:`, err)
      }
    }
  }

  // ─── 2. Promocije koje ističu ───────────────────────────────────────────────

  for (const days of PROMOTION_DAYS) {
    const { data: listings, error } = await supabase
      .from('listings')
      .select('id, title, slug, user_id')
      .not('promoted_until', 'is', null)
      .gte('promoted_until', new Date(Date.now() + (days * 24 - 1) * 3600000).toISOString())
      .lte('promoted_until', new Date(Date.now() + (days * 24 + 1) * 3600000).toISOString())

    if (error) {
      console.error(`Error fetching promotions expiring in ${days} days:`, error.message)
      continue
    }

    if (!listings || listings.length === 0) continue

    for (const listing of listings) {
      await createNotification(supabase, {
        user_id: listing.user_id,
        type: 'promotion_expiring',
        title: 'Promocija ističe uskoro',
        message: `Promocija za oglas "${listing.title}" ističe za ${days === 1 ? '1 dan' : `${days} dana`}.`,
        link: `/oglas/${listing.slug}`,
        listing_id: listing.id,
      })
      notificationsCreated++
    }
  }

  return NextResponse.json({
    success: true,
    emailsSent: totalSent,
    notificationsCreated,
  })
}
