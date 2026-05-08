import type { Metadata } from 'next'

const REG_OG = '/og-images/moto-oglasi-registracija.png'
const REG_TITLE = 'Registracija'
const REG_DESCRIPTION =
  'Registrujte svoj nalog na Moto oglasima kao pojedinac ili firma. Postavite svoj oglas, komunicirajte sa kupcima i drugim prodavcima. Promovišite svoje oglase.'

export const metadata: Metadata = {
  title: REG_TITLE,
  description: REG_DESCRIPTION,
  openGraph: {
    title: REG_TITLE,
    description: REG_DESCRIPTION,
    images: [{ url: REG_OG, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    images: [REG_OG],
  },
}

export default function RegistracijaLayout({ children }: { children: React.ReactNode }) {
  return children
}
