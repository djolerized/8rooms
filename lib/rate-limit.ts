import { NextRequest, NextResponse } from 'next/server'

/**
 * In-memory rate limiter.
 * Ogranicava broj zahteva po IP adresi u datom vremenskom prozoru.
 *
 * NAPOMENA: Ovo radi po instanci servera — na Vercel-u svaki
 * serverless poziv ima svoj memorijski prostor, pa je ovo
 * best-effort zastita. Za produkcionu zastitu koristiti
 * Vercel WAF ili Upstash Redis rate limiter.
 */

type RateLimitEntry = {
  count: number
  resetAt: number
}

const store = new Map<string, RateLimitEntry>()

// Cistimo stare unose na svakih 60 sekundi
const CLEANUP_INTERVAL = 60_000
let lastCleanup = Date.now()

function cleanup() {
  const now = Date.now()
  if (now - lastCleanup < CLEANUP_INTERVAL) return
  lastCleanup = now
  store.forEach((entry, key) => {
    if (entry.resetAt < now) store.delete(key)
  })
}

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    '127.0.0.1'
  )
}

/**
 * Proveri rate limit za dati zahtev.
 * @param req - NextRequest objekat
 * @param limit - Maksimalan broj zahteva u prozoru (default: 60)
 * @param windowMs - Vremenski prozor u milisekundama (default: 60000 = 1 minut)
 * @returns NextResponse sa 429 statusom ako je limit prekoracen, inace null
 */
export function rateLimit(
  req: NextRequest,
  { limit = 60, windowMs = 60_000 }: { limit?: number; windowMs?: number } = {}
): NextResponse | null {
  cleanup()

  const ip = getClientIp(req)
  const key = `${ip}:${req.nextUrl.pathname}`
  const now = Date.now()

  const entry = store.get(key)

  if (!entry || entry.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs })
    return null
  }

  entry.count++

  if (entry.count > limit) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000)
    return NextResponse.json(
      { error: 'Previse zahteva. Pokusajte ponovo za malo.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfter),
          'X-RateLimit-Limit': String(limit),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(entry.resetAt),
        },
      }
    )
  }

  return null
}
