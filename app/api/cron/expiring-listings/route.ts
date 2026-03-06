import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { resend, EMAIL_FROM } from '@/lib/email/resend'
import ListingExpiringEmail from '@/emails/listing-expiring'

export const dynamic = 'force-dynamic'

const DAYS_TO_NOTIFY = [7, 3, 1]

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()
  let totalSent = 0

  for (const days of DAYS_TO_NOTIFY) {
    const { data: listings, error } = await supabase
      .from('listings')
      .select(`
        id, title, slug,
        user:profiles!listings_user_id_fkey(email),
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
      const userArr = listing.user as { email: string }[] | null
      const email = Array.isArray(userArr) ? userArr[0]?.email : (listing.user as { email: string } | null)?.email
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

  return NextResponse.json({ success: true, emailsSent: totalSent })
}
