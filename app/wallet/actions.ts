'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

// ─── Kupi paket promocije ──────────────────────────────────────────────────────

export async function purchasePromotion(
  packageId: number,
  listingId: number
): Promise<{ error?: string }> {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Niste prijavljeni.' }

  // Učitaj paket
  const { data: pkg, error: pkgError } = await supabase
    .from('promotion_packages')
    .select('id, name, type, duration_days, price, is_active')
    .eq('id', packageId)
    .eq('is_active', true)
    .single()

  if (pkgError || !pkg) return { error: 'Paket promocije nije pronađen.' }

  // Učitaj wallet
  const { data: wallet } = await supabase
    .from('wallets')
    .select('balance')
    .eq('user_id', user.id)
    .maybeSingle()

  const balance = parseFloat((wallet?.balance ?? 0).toString())
  const price = parseFloat(pkg.price.toString())

  if (balance < price) return { error: 'Nemate dovoljno kredita. Kontaktirajte nas na podrska@motooglasi.rs' }

  // Provjeri da oglas pripada korisniku i da je aktivan
  const { data: listing, error: listingError } = await supabase
    .from('listings')
    .select('id, status')
    .eq('id', listingId)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single()

  if (listingError || !listing) return { error: 'Oglas nije pronađen ili nije aktivan.' }

  // Oduzmi kredit
  const newBalance = balance - price
  const { error: walletError } = await supabase
    .from('wallets')
    .upsert(
      { user_id: user.id, balance: newBalance, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )

  if (walletError) return { error: 'Greška pri oduzimanju kredita.' }

  // Kreiraj transakciju
  const { data: txData, error: txError } = await supabase
    .from('wallet_transactions')
    .insert({
      user_id: user.id,
      amount: -price,
      type: 'promotion_purchase',
      description: pkg.name,
      listing_id: listingId,
    })
    .select('id')
    .single()

  if (txError || !txData) return { error: 'Greška pri kreiranju transakcije.' }

  // Izračunaj expires_at
  const durationDays = pkg.duration_days ?? 1
  const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString()

  // Ažuriraj oglas
  const { error: updateError } = await supabase
    .from('listings')
    .update({
      promoted_until: expiresAt,
      promotion_type: pkg.type,
    })
    .eq('id', listingId)
    .eq('user_id', user.id)

  if (updateError) return { error: 'Greška pri aktiviranju promocije na oglasu.' }

  // Snimi listing_promotion zapis
  const { error: promoError } = await supabase.from('listing_promotions').insert({
    listing_id: listingId,
    user_id: user.id,
    package_id: packageId,
    transaction_id: txData.id,
    started_at: new Date().toISOString(),
    expires_at: expiresAt,
  })

  if (promoError) return { error: 'Greška pri čuvanju zapisa promocije.' }

  revalidatePath('/wallet')
  revalidatePath('/moj-nalog')
  revalidatePath('/')
  revalidatePath('/oglas/', 'layout')

  return {}
}
