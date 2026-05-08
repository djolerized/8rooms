import type { Metadata } from 'next'

const PRIJAVA_OG = '/og-images/moto-oglasi-prijava.png'
const PRIJAVA_TITLE = 'Prijava'
const PRIJAVA_DESCRIPTION =
  'Prijavite se u svoj nalog na Moto oglasima. Postavite svoj oglas, komunicirajte sa kupcima i drugim prodavcima. Promovišite svoje oglase.'

export const metadata: Metadata = {
  title: PRIJAVA_TITLE,
  description: PRIJAVA_DESCRIPTION,
  openGraph: {
    title: PRIJAVA_TITLE,
    description: PRIJAVA_DESCRIPTION,
    images: [{ url: PRIJAVA_OG, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: [PRIJAVA_OG],
  },
}

export default function PrijavaLayout({ children }: { children: React.ReactNode }) {
  return children
}
