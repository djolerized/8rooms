import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getLocale } from 'next-intl/server'
import { SupabaseProvider } from '@/components/providers/SupabaseProvider'
import { createAdminClient } from '@/lib/supabase/admin'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import BottomNav from '@/components/layout/BottomNav'
import './globals.css'

async function getGtmId(): Promise<string | null> {
  try {
    const supabase = createAdminClient()
    const { data } = await supabase
      .from('global_settings')
      .select('value')
      .eq('key', 'gtm_id')
      .single()
    if (data?.value) return data.value
  } catch {}
  return process.env.NEXT_PUBLIC_GTM_ID ?? null
}

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://motooglasi.rs'),
  title: 'motooglasi.rs — Oglasi za motocikle u Srbiji',
  description:
    'Oglasnik za motocikliste. Kupi ili prodaj motocikl, opremu i delove — brzo i jednostavno.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180' },
    ],
  },
  openGraph: {
    siteName: 'motooglasi.rs',
    locale: 'sr_RS',
    type: 'website',
    images: [
      {
        url: '/web-app-manifest-512x512.png',
        width: 512,
        height: 512,
        alt: 'motooglasi.rs',
      },
    ],
  },
  twitter: {
    card: 'summary',
    images: ['/web-app-manifest-512x512.png'],
  },
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = await getLocale()
  const messages = await getMessages()
  const gtmId = await getGtmId()

  return (
    <html lang={locale} className={inter.variable}>
      <head>
        {gtmId && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${gtmId}');`,
            }}
          />
        )}
      </head>
      <body className="font-sans">
        {gtmId && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        )}
        <SupabaseProvider>
          <NextIntlClientProvider messages={messages}>
            <Header />
            <main className="pb-16 md:pb-0">
              {children}
            </main>
            <Footer />
            <BottomNav />
          </NextIntlClientProvider>
        </SupabaseProvider>
      </body>
    </html>
  )
}
