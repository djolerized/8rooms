/**
 * Shared i18n configuration — importovati odavde u middleware i request.ts
 * Dodavanje novog locale-a: dodati u locales niz i kreirati messages/{locale}.json
 */
export const locales = ['sr'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'sr';
