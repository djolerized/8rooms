import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, locales, type Locale } from '../i18n';

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;

  // Fallback na defaultLocale ako nema locale-a u URL-u (bez i18n rutiranja)
  if (!locale || !locales.includes(locale as Locale)) {
    locale = defaultLocale;
  }

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
    timeZone: 'Europe/Belgrade',
    formats: {
      dateTime: {
        short: { day: 'numeric', month: 'short', year: 'numeric' },
        long: { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' },
      },
      number: {
        rsd: { style: 'currency', currency: 'RSD', maximumFractionDigits: 0 },
        eur: { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 },
      },
    },
  };
});
