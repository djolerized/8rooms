'use server'

import { revalidatePath } from 'next/cache'
import { getAdminClient } from '@/lib/auth-helpers'

export async function adminApprovePayment(
  transactionId: number
): Promise<{ error?: string }> {
  const supabase = await getAdminClient()

  // Dohvati transakciju
  const { data: tx, error: fetchError } = await supabase
    .from('wallet_transactions')
    .select('user_id, amount, status')
    .eq('id', transactionId)
    .single()

  if (fetchError || !tx) return { error: 'Transakcija nije pronađena.' }
  if (tx.status !== 'pending') return { error: 'Transakcija nije na čekanju.' }

  // Dohvati trenutni balans
  const { data: wallet, error: walletFetchError } = await supabase
    .from('wallets')
    .select('balance')
    .eq('user_id', tx.user_id)
    .single()

  if (walletFetchError || !wallet) return { error: 'Wallet nije pronađen.' }

  const newBalance = Number(wallet.balance) + Number(tx.amount)

  // Kreditiraj wallet i označi transakciju kao završenu
  const [{ error: walletError }, { error: txError }] = await Promise.all([
    supabase
      .from('wallets')
      .update({ balance: newBalance, updated_at: new Date().toISOString() })
      .eq('user_id', tx.user_id),
    supabase
      .from('wallet_transactions')
      .update({ status: 'completed' })
      .eq('id', transactionId),
  ])

  if (walletError) return { error: walletError.message }
  if (txError) return { error: txError.message }

  revalidatePath('/admin/promocije')
  return {}
}

export async function adminRejectPayment(
  transactionId: number
): Promise<{ error?: string }> {
  const supabase = await getAdminClient()

  const { data: tx, error: fetchError } = await supabase
    .from('wallet_transactions')
    .select('status')
    .eq('id', transactionId)
    .single()

  if (fetchError || !tx) return { error: 'Transakcija nije pronađena.' }
  if (tx.status !== 'pending') return { error: 'Transakcija nije na čekanju.' }

  const { error } = await supabase
    .from('wallet_transactions')
    .update({ status: 'failed' })
    .eq('id', transactionId)

  if (error) return { error: error.message }

  revalidatePath('/admin/promocije')
  return {}
}
