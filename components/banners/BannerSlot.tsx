'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'

type BannerPosition = 'homepage_top' | 'category_top' | 'listing_sidebar'

interface Banner {
  id: number
  image_desktop: string
  image_mobile: string
  link_url: string | null
  link_target: string
}

export default function BannerSlot({ position }: { position: BannerPosition }) {
  const [banners, setBanners] = useState<Banner[]>([])
  const [current, setCurrent] = useState(0)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    const now = new Date().toISOString()

    supabase
      .from('banners')
      .select('id, image_desktop, image_mobile, link_url, link_target')
      .eq('position', position)
      .eq('is_active', true)
      .or(`starts_at.is.null,starts_at.lte.${now}`)
      .or(`ends_at.is.null,ends_at.gte.${now}`)
      .then(({ data }) => {
        if (data && data.length > 0) setBanners(data)
      })
  }, [position])

  useEffect(() => {
    if (banners.length <= 1) return

    const interval = setInterval(() => {
      setVisible(false)
      setTimeout(() => {
        setCurrent((prev) => (prev + 1) % banners.length)
        setVisible(true)
      }, 300)
    }, 5000)

    return () => clearInterval(interval)
  }, [banners.length])

  if (banners.length === 0) return null

  const banner = banners[current]

  const content = (
    <>
      <Image
        src={banner.image_desktop}
        alt=""
        width={1280}
        height={200}
        className="hidden md:block w-full h-auto rounded-xl"
      />
      <Image
        src={banner.image_mobile}
        alt=""
        width={640}
        height={200}
        className="md:hidden w-full h-auto rounded-xl"
      />
    </>
  )

  const wrapper = (
    <div
      className="transition-opacity duration-300"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {banner.link_url ? (
        <a
          href={banner.link_url}
          target={banner.link_target || '_blank'}
          rel="noopener noreferrer"
        >
          {content}
        </a>
      ) : (
        content
      )}
    </div>
  )

  return wrapper
}
