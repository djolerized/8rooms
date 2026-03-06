import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Rute koje zahtevaju login i završen onboarding
const PROTECTED_ROUTES = [
  '/moj-nalog',
  '/postavi-oglas',
  '/uredi-oglas',
  '/poruke',
  '/wallet',
  '/admin',
]

// Rute izuzete od onboarding i email verifikacije provere
const ONBOARDING_EXEMPT = [
  '/onboarding',
  '/prijava',
  '/registracija',
  '/auth',
  '/zaboravljena-lozinka',
  '/nova-lozinka',
  '/verifikacija-emaila',
]

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Ažuriramo request kolačiće
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          // Kreiramo novi response sa ažuriranim requestom
          supabaseResponse = NextResponse.next({ request });
          // Ažuriramo response kolačiće
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // VAŽNO: auth.getUser() mora biti pozvan da bi se sesija osvježila.
  // Ne uklanjaj ovaj poziv — bez njega sesija istječe neočekivano.
  const { data: { user } } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_ROUTES.some((route) => pathname.startsWith(route));
  const isExempt = ONBOARDING_EXEMPT.some((route) => pathname.startsWith(route));

  // Neulogovani korisnik pristupa zaštićenoj ruti — preusmeri na prijavu.
  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = '/prijava';
    url.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(url);
  }

  // Ako je korisnik ulogovan ali nije verifikovao email, preusmeri na verifikaciju.
  if (user && isProtected && !isExempt && !user.email_confirmed_at) {
    const url = request.nextUrl.clone();
    url.pathname = '/verifikacija-emaila';
    return NextResponse.redirect(url);
  }

  // Ako je korisnik ulogovan i pristupa zaštićenoj ruti, proveri onboarding.
  if (user && isProtected && !isExempt) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('onboarding_completed')
      .eq('id', user.id)
      .single();

    // Preusmeri ako profil još ne postoji ILI onboarding nije završen.
    if (!profile || !profile.onboarding_completed) {
      const url = request.nextUrl.clone();
      url.pathname = '/onboarding';
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Pokreći middleware na svim rutama OSIM:
     * - _next/static  (statički fajlovi)
     * - _next/image   (optimizacija slika)
     * - favicon.ico, sitemap.xml, robots.txt
     * - Statički mediji (slike, fontovi...)
     */
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2)$).*)",
  ],
};
