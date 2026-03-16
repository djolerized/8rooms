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
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const [touchStartX, setTouchStartX] = useState(0)

  const openLightbox = (index: number) => {
    setLightboxIndex(index)
    setLightboxOpen(true)
  }

  const closeLightbox = () => setLightboxOpen(false)

  const prevImage = useCallback(
    () => setActiveIndex((i) => (i === 0 ? images.length - 1 : i - 1)),
    [images.length]
  )
  const nextImage = useCallback(
    () => setActiveIndex((i) => (i === images.length - 1 ? 0 : i + 1)),
    [images.length]
  )

  const prev = useCallback(
    () => setLightboxIndex((i) => (i === 0 ? images.length - 1 : i - 1)),
    [images.length]
  )
  const next = useCallback(
    () => setLightboxIndex((i) => (i === images.length - 1 ? 0 : i + 1)),
    [images.length]
  )

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX)
  }

  const handleTouchEndGallery = (e: React.TouchEvent) => {
    const diff = touchStartX - e.changedTouches[0].clientX
    if (diff > 50) nextImage()
    if (diff < -50) prevImage()
  }

  const handleTouchEndLightbox = (e: React.TouchEvent) => {
    const diff = touchStartX - e.changedTouches[0].clientX
    if (diff > 50) next()
    if (diff < -50) prev()
  }

  // Keyboard navigation for gallery
  useEffect(() => {
    if (lightboxOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prevImage()
      if (e.key === 'ArrowRight') nextImage()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxOpen, prevImage, nextImage])

  // Keyboard navigation for lightbox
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

  // Fixed thumbnail positions: images[1..4]
  const thumbImages = images.slice(1, 5)
  const extraCount = images.length - 5
  const hasExtra = extraCount > 0

  return (
    <div>
      {/* Desktop: main (60%) + 2x2 grid (40%) */}
      <div className="flex gap-2">
        {/* Main image */}
        <div
          className="relative aspect-[4/3] bg-[#F7F7F7] rounded-xl overflow-hidden cursor-zoom-in group flex-[3] min-w-0"
          onClick={() => openLightbox(activeIndex)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEndGallery}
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
        </div>

        {/* 2x2 thumbnail grid — desktop only */}
        {thumbImages.length > 0 && (
          <div className="hidden md:grid grid-cols-2 gap-2 flex-[2] min-w-0">
            {thumbImages.map((img, i) => {
              const realIndex = i + 1
              const isLastThumb = i === 3
              const showOverlay = isLastThumb && hasExtra

              return (
                <button
                  key={realIndex}
                  onClick={() => {
                    if (showOverlay) {
                      openLightbox(realIndex)
                    } else {
                      setActiveIndex(realIndex)
                    }
                  }}
                  className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#F7F7F7] group/thumb"
                  aria-label={
                    showOverlay
                      ? `Pogledaj još ${extraCount} slika`
                      : `Slika ${realIndex + 1}`
                  }
                >
                  <Image
                    src={img.url}
                    alt={`${title} — thumbnail ${realIndex + 1}`}
                    fill
                    className="object-cover group-hover/thumb:scale-105 transition-transform duration-200"
                    sizes="20vw"
                  />
                  {showOverlay && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center hover:bg-black/60 transition-colors">
                      <span className="text-white font-semibold text-base">
                        + {extraCount} slika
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
            className="absolute top-4 right-4 text-white/80 hover:text-white p-2 transition-colors z-10"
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
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEndLightbox}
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
