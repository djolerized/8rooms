import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  // Kreiramo inicijalni response koji prosljeđujemo requestu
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
          // Ažuriramo request kolačiće (request.cookies.set ne prima options)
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
  await supabase.auth.getUser();

  return supabaseResponse;
}
