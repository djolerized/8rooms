import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getLocale } from 'next-intl/server'
import { SupabaseProvider } from '@/components/providers/SupabaseProvider'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://motooglasi.rs'),
  title: 'motooglasi.rs — Oglasi za motocikle u Srbiji',
  description:
    'Kupi ili prodaj motocikl, kacigu, opremu i delove. Najveći srpski oglasnik za motocikliste.',
  openGraph: {
    siteName: 'motooglasi.rs',
    locale: 'sr_RS',
    type: 'website',
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = await getLocale()
  const messages = await getMessages()

  return (
    <html lang={locale} className={inter.variable}>
      <body className="font-sans">
        <SupabaseProvider>
          <NextIntlClientProvider messages={messages}>
            <Header />
            {children}
            <Footer />
          </NextIntlClientProvider>
        </SupabaseProvider>
      </body>
    </html>
  )
}
