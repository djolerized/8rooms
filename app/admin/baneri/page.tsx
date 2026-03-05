import { createAdminClient } from '@/lib/supabase/admin'
import BaneriTable from './BaneriTable'

export const metadata = { title: 'Baneri | Admin | motooglasi.rs' }

// ─── Tipovi ──────────────────────────────────────────────────────────────────

export type AdminBanner = {
  id: number
  name: string
  position: string
  image_desktop: string
  image_mobile: string
  link_url: string | null
  link_target: string
  is_active: boolean
  starts_at: string | null
  ends_at: string | null
  created_at: string
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function AdminBaneriPage() {
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('banners')
    .select('id, name, position, image_desktop, image_mobile, link_url, link_target, is_active, starts_at, ends_at, created_at')
    .order('created_at', { ascending: false })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const banners: AdminBanner[] = ((data ?? []) as any[]).map((r) => ({
    id: r.id,
    name: r.name,
    position: r.position,
    image_desktop: r.image_desktop,
    image_mobile: r.image_mobile,
    link_url: r.link_url ?? null,
    link_target: r.link_target ?? '_blank',
    is_active: r.is_active ?? true,
    starts_at: r.starts_at ?? null,
    ends_at: r.ends_at ?? null,
    created_at: r.created_at,
  }))

  return <BaneriTable banners={banners} />
}
