'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, X, Expand } from 'lucide-react'

interface GalleryImage {
  url: string
  is_primary: boolean
}

interface ImageGalleryProps {
  images: GalleryImage[]
  title: string
}

export default function ImageGallery({ images, title }: ImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(() => {
    const idx = images.findIndex((img) => img.is_primary)
    return idx >= 0 ? idx : 0
  })
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)

  const openLightbox = (index: number) => {
    setLightboxIndex(index)
    setLightboxOpen(true)
  }

  const closeLightbox = () => setLightboxOpen(false)

  const prev = useCallback(
    () => setLightboxIndex((i) => (i === 0 ? images.length - 1 : i - 1)),
    [images.length]
  )
  const next = useCallback(
    () => setLightboxIndex((i) => (i === images.length - 1 ? 0 : i + 1)),
    [images.length]
  )

  useEffect(() => {
    if (!lightboxOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [lightboxOpen, prev, next])

  if (images.length === 0) {
    return (
      <div className="aspect-[4/3] bg-[#F7F7F7] rounded-xl flex items-center justify-center">
        <span className="text-[#717171] text-sm">Nema slika</span>
      </div>
    )
  }

  const thumbImages = images.filter((_, i) => i !== activeIndex).slice(0, 4)

  return (
    <div>
      {/* Desktop: main + 2x2 grid | Mobile: just main */}
      <div className="flex gap-2">
        {/* Main image */}
        <div
          className="relative aspect-[4/3] bg-[#F7F7F7] rounded-xl overflow-hidden cursor-zoom-in group flex-1 min-w-0"
          onClick={() => openLightbox(activeIndex)}
        >
          <Image
            src={images[activeIndex].url}
            alt={`${title} — slika ${activeIndex + 1}`}
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 60vw"
            priority
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
          <div className="absolute bottom-3 right-3 bg-black/50 text-white rounded-lg p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <Expand size={16} />
          </div>
          {images.length > 1 && (
            <span className="absolute bottom-3 left-3 bg-black/50 text-white text-xs rounded-md px-2 py-0.5">
              {activeIndex + 1} / {images.length}
            </span>
          )}
        </div>

        {/* 2x2 thumbnail grid — desktop only */}
        {thumbImages.length > 0 && (
          <div className="hidden md:grid grid-cols-2 gap-2 w-[40%] flex-shrink-0">
            {thumbImages.map((img, i) => {
              const realIndex = images.indexOf(img)
              return (
                <button
                  key={i}
                  onClick={() => setActiveIndex(realIndex)}
                  className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#F7F7F7] group/thumb"
                  aria-label={`Slika ${realIndex + 1}`}
                >
                  <Image
                    src={img.url}
                    alt={`${title} — thumbnail ${i + 1}`}
                    fill
                    className="object-cover group-hover/thumb:scale-105 transition-transform duration-200"
                    sizes="20vw"
                  />
                  {/* Show remaining count on last thumb */}
                  {i === 3 && images.length > 5 && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <span className="text-white font-semibold text-sm">
                        +{images.length - 5}
                      </span>
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Mobile thumbnails — horizontal scroll */}
      {images.length > 1 && (
        <div className="flex gap-2 mt-2 overflow-x-auto pb-1 md:hidden scrollbar-thin">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setActiveIndex(i)}
              className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                i === activeIndex
                  ? 'border-[#E86517] opacity-100'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
              aria-label={`Slika ${i + 1}`}
            >
              <Image
                src={img.url}
                alt={`${title} — thumbnail ${i + 1}`}
                fill
                className="object-cover"
                sizes="64px"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
          onClick={closeLightbox}
        >
          <button
            className="absolute top-4 right-4 text-white/80 hover:text-white p-2 transition-colors"
            onClick={closeLightbox}
            aria-label="Zatvori"
          >
            <X size={28} />
          </button>

          <span className="absolute top-5 left-1/2 -translate-x-1/2 text-white/60 text-sm">
            {lightboxIndex + 1} / {images.length}
          </span>

          {images.length > 1 && (
            <button
              className="absolute left-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-2 bg-black/30 rounded-full transition-colors z-10"
              onClick={(e) => {
                e.stopPropagation()
                prev()
              }}
              aria-label="Prethodna slika"
            >
              <ChevronLeft size={32} />
            </button>
          )}

          <div
            className="relative w-full h-full max-w-5xl max-h-[85vh] mx-16"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={images[lightboxIndex].url}
              alt={`${title} — slika ${lightboxIndex + 1}`}
              fill
              className="object-contain"
              sizes="100vw"
            />
          </div>

          {images.length > 1 && (
            <button
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-2 bg-black/30 rounded-full transition-colors z-10"
              onClick={(e) => {
                e.stopPropagation()
                next()
              }}
              aria-label="Sledeća slika"
            >
              <ChevronRight size={32} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
