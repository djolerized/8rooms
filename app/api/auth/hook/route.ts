'use server'

import { NextRequest, NextResponse } from 'next/server'
import { sendVerificationEmail } from '@/lib/email/send'

/**
 * Supabase Auth Hook endpoint za custom email slanje.
 *
 * Konfiguracija u Supabase Dashboard:
 * Authentication → Hooks → Send Email Hook → HTTPS
 * URL: https://motooglasi.rs/api/auth/hook
 * HTTP Header: Authorization: Bearer <SUPABASE_AUTH_HOOK_SECRET>
 *
 * Dodaj SUPABASE_AUTH_HOOK_SECRET u .env.local
 */
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const expectedToken = process.env.SUPABASE_AUTH_HOOK_SECRET

  if (expectedToken && authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const payload = await request.json()

    // Supabase šalje: { user, email_data: { token, token_hash, redirect_to, email_action_type } }
    const { user, email_data } = payload

    if (!user?.email || !email_data) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
    }

    const { token_hash, redirect_to, email_action_type } = email_data

    if (email_action_type === 'signup' || email_action_type === 'email_change') {
      const confirmUrl = `https://motooglasi.rs/auth/confirm?token_hash=${token_hash}&type=${email_action_type}&next=${redirect_to || '/onboarding'}`
      await sendVerificationEmail(user.email, confirmUrl)
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
