import { createAdminClient } from './admin'

/**
 * Izvlači storage path iz Supabase Storage javnog URL-a.
 * URL format: https://<ref>.supabase.co/storage/v1/object/public/listing-images/<path>
 */
function extractStoragePath(url: string): string | null {
  const marker = '/storage/v1/object/public/listing-images/'
  const idx = url.indexOf(marker)
  if (idx === -1) return null
  return decodeURIComponent(url.slice(idx + marker.length))
}

/**
 * Briše sve slike oglasa iz Supabase Storage bucketa.
 * Poziva se PRE brisanja oglasa iz baze (jer ON DELETE CASCADE briše listing_images redove).
 */
export async function deleteListingImages(listingId: number): Promise<void> {
  const admin = createAdminClient()

  // Učitaj sve URL-ove slika za ovaj oglas
  const { data: images } = await admin
    .from('listing_images')
    .select('url')
    .eq('listing_id', listingId)

  if (!images || images.length === 0) return

  const paths = images
    .map((img) => extractStoragePath(img.url))
    .filter((p): p is string => p !== null)

  if (paths.length === 0) return

  await admin.storage.from('listing-images').remove(paths)
}

/**
 * Briše pojedinačne slike iz Storage bucketa po URL-ovima.
 * Koristi se pri uređivanju oglasa kada korisnik ukloni neke slike.
 */
export async function deleteImagesByUrls(urls: string[]): Promise<void> {
  if (urls.length === 0) return

  const paths = urls
    .map((url) => extractStoragePath(url))
    .filter((p): p is string => p !== null)

  if (paths.length === 0) return

  const admin = createAdminClient()
  await admin.storage.from('listing-images').remove(paths)
}
