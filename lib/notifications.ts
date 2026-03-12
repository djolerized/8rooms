import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Kreira notifikaciju uz proveru duplikata (isti tip + isti listing u poslednjih 24h).
 * Koristi service-role ili server klijent koji ima INSERT dozvolu.
 */
export async function createNotification(
  supabase: SupabaseClient,
  params: {
    user_id: string
    type: string
    title: string
    message: string
    link?: string | null
    listing_id?: number | null
  }
) {
  // Spreči duplikate — proveri da ne postoji ista notifikacija u poslednjih 24h
  if (params.link) {
    const { data: existing } = await supabase
      .from('notifications')
      .select('id')
      .eq('user_id', params.user_id)
      .eq('type', params.type)
      .eq('link', params.link)
      .gte('created_at', new Date(Date.now() - 24 * 3600000).toISOString())
      .limit(1)

    if (existing && existing.length > 0) return
  }

  await supabase.from('notifications').insert({
    user_id: params.user_id,
    type: params.type,
    title: params.title,
    message: params.message,
    link: params.link ?? null,
  })
}

/**
 * Obavesti sve korisnike koji su lajkovali oglas da je oglas uklonjen/prodat.
 * Poziva se pre brisanja oglasa ili pri promeni statusa na 'sold'.
 */
export async function notifyFavoritesListingRemoved(
  supabase: SupabaseClient,
  listingId: number,
  excludeUserId?: string
) {
  // Dohvati podatke o oglasu pre brisanja
  const { data: listing } = await supabase
    .from('listings')
    .select('title, slug')
    .eq('id', listingId)
    .single()

  if (!listing) return

  // Dohvati sve korisnike koji su sačuvali ovaj oglas
  const { data: favorites } = await supabase
    .from('favorites')
    .select('user_id')
    .eq('listing_id', listingId)

  if (!favorites || favorites.length === 0) return

  for (const fav of favorites) {
    // Ne obaveštavaj vlasnika koji briše/prodaje svoj oglas
    if (fav.user_id === excludeUserId) continue

    await createNotification(supabase, {
      user_id: fav.user_id,
      type: 'favorite_removed',
      title: 'Oglas koji pratite je uklonjen',
      message: `Oglas "${listing.title}" koji ste sačuvali je uklonjen ili prodat.`,
      link: `/oglas/${listing.slug}`,
      listing_id: listingId,
    })
  }
}
