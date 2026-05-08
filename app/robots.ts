import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/moj-nalog',
          '/poruke',
          '/wallet',
          '/adresar/moj-profil',
        ],
      },
    ],
    sitemap: 'https://motooglasi.rs/sitemap.xml',
  }
}
