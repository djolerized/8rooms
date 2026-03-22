'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, X, Expand, Play } from 'lucide-react'
import { getYouTubeEmbedUrl, getYouTubeVideoId } from '@/lib/youtube'

interface GalleryImage {
  url: string
  is_primary: boolean
}

interface ImageGalleryProps {
  images: GalleryImage[]
  title: string
  youtubeUrl?: string | null
}

type SlideItem =
  | { type: 'video'; thumbnailUrl: string; embedUrl: string }
  | { type: 'image'; url: string; is_primary: boolean }

export default function ImageGallery({ images, title, youtubeUrl }: ImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(() => {
    // Start on the first image slide (skip video at index 0 if present)
    if (youtubeUrl && images.length > 0) return 1
    return 0
  })
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const [touchStartX, setTouchStartX] = useState(0)
  const [activeIsVideo, setActiveIsVideo] = useState(false)

  // Build slides array: video first (if exists), then images
  const slides: SlideItem[] = []
  let videoSlide: SlideItem | null = null
  if (youtubeUrl) {
    const embedUrl = getYouTubeEmbedUrl(youtubeUrl)
    const videoId = getYouTubeVideoId(youtubeUrl)
    if (embedUrl && videoId) {
      videoSlide = {
        type: 'video',
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        embedUrl,
      }
      slides.push(videoSlide)
    }
  }
  for (const img of images) {
    slides.push({ type: 'image', url: img.url, is_primary: img.is_primary })
  }

  const openLightbox = (index: number) => {
    // Don't open lightbox when video is active or for video slides
    if (activeIsVideo) return
    if (slides[index]?.type === 'video') return
    setLightboxIndex(index)
    setLightboxOpen(true)
  }

  const closeLightbox = () => setLightboxOpen(false)

  // Navigate only through image slides (skip video at index 0)
  const firstImageIdx = videoSlide ? 1 : 0
  const prevImage = useCallback(
    () => {
      setActiveIsVideo(false)
      setActiveIndex((i) => (i <= firstImageIdx ? slides.length - 1 : i - 1))
    },
    [slides.length, firstImageIdx]
  )
  const nextImage = useCallback(
    () => {
      setActiveIsVideo(false)
      setActiveIndex((i) => (i >= slides.length - 1 ? firstImageIdx : i + 1))
    },
    [slides.length, firstImageIdx]
  )

  // Lightbox prev/next only counts image slides
  const imageSlidesForLightbox = slides
    .map((s, i) => ({ slide: s, originalIndex: i }))
    .filter((x) => x.slide.type === 'image')

  const prev = useCallback(() => {
    setLightboxIndex((i) => {
      const currentLbIdx = imageSlidesForLightbox.findIndex((x) => x.originalIndex === i)
      const prevLbIdx = currentLbIdx <= 0 ? imageSlidesForLightbox.length - 1 : currentLbIdx - 1
      return imageSlidesForLightbox[prevLbIdx].originalIndex
    })
  }, [imageSlidesForLightbox])

  const next = useCallback(() => {
    setLightboxIndex((i) => {
      const currentLbIdx = imageSlidesForLightbox.findIndex((x) => x.originalIndex === i)
      const nextLbIdx = currentLbIdx >= imageSlidesForLightbox.length - 1 ? 0 : currentLbIdx + 1
      return imageSlidesForLightbox[nextLbIdx].originalIndex
    })
  }, [imageSlidesForLightbox])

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

  if (slides.length === 0) {
    return (
      <div className="aspect-[4/3] bg-[#F7F7F7] rounded-xl flex items-center justify-center">
        <span className="text-[#717171] text-sm">Nema slika</span>
      </div>
    )
  }

  // Thumbnail row: video thumb first (always visible if exists), then image slides
  // For desktop grid: show up to 4 thumbnails
  const imageSlides = slides.filter(s => s.type === 'image')
  const thumbItems: { slide: SlideItem; isVideoThumb: boolean; imageIndex: number }[] = []
  if (videoSlide) {
    thumbItems.push({ slide: videoSlide, isVideoThumb: true, imageIndex: -1 })
  }
  for (let i = 0; i < imageSlides.length; i++) {
    const idx = slides.indexOf(imageSlides[i])
    thumbItems.push({ slide: imageSlides[i], isVideoThumb: false, imageIndex: idx })
  }
  // For desktop: show first 4 thumb items (video thumb counts as one)
  const desktopThumbs = thumbItems.slice(0, 4)
  const extraCount = thumbItems.length - 4
  const hasExtra = extraCount > 0

  const activeSlide = slides[activeIndex]

  return (
    <div>
      {/* Desktop: main (60%) + 2x2 grid (40%) */}
      <div className="flex gap-2">
        {/* Main image/video */}
        <div
          className="relative aspect-[4/3] bg-[#F7F7F7] rounded-xl overflow-hidden group flex-[3] min-w-0"
          onClick={() => {
            if (!activeIsVideo && activeSlide.type === 'image') {
              openLightbox(activeIndex)
            }
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEndGallery}
          style={{ cursor: activeIsVideo ? 'default' : 'zoom-in' }}
        >
          {activeIsVideo && videoSlide?.type === 'video' ? (
            <iframe
              src={`${videoSlide.embedUrl}&autoplay=1`}
              width="100%"
              height="100%"
              className="absolute inset-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope"
              title="YouTube video"
            />
          ) : (
            <>
              <Image
                src={(activeSlide as { type: 'image'; url: string }).url}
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
            </>
          )}
        </div>

        {/* 2x2 thumbnail grid — desktop only */}
        {desktopThumbs.length > 0 && (
          <div className="hidden md:grid grid-cols-2 gap-2 flex-[2] min-w-0">
            {desktopThumbs.map((item, i) => {
              const isLastThumb = i === 3
              const showOverlay = isLastThumb && hasExtra
              const thumbSrc = item.isVideoThumb && item.slide.type === 'video'
                ? item.slide.thumbnailUrl
                : item.slide.type === 'image' ? item.slide.url : ''

              return (
                <button
                  key={i}
                  onClick={() => {
                    if (item.isVideoThumb) {
                      setActiveIsVideo(true)
                    } else if (showOverlay) {
                      openLightbox(item.imageIndex)
                    } else {
                      setActiveIsVideo(false)
                      setActiveIndex(item.imageIndex)
                    }
                  }}
                  className={`relative aspect-[4/3] rounded-lg overflow-hidden bg-[#F7F7F7] group/thumb ${
                    item.isVideoThumb && activeIsVideo
                      ? 'ring-2 ring-[#E86517]'
                      : !item.isVideoThumb && !activeIsVideo && item.imageIndex === activeIndex
                        ? 'ring-2 ring-[#E86517]'
                        : ''
                  }`}
                  aria-label={
                    item.isVideoThumb
                      ? 'Video'
                      : showOverlay
                        ? `Pogledaj još ${extraCount} slika`
                        : `Slika ${item.imageIndex + 1}`
                  }
                >
                  {item.isVideoThumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumbSrc}
                      alt={`${title} — video thumbnail`}
                      className="absolute inset-0 w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <Image
                      src={thumbSrc}
                      alt={`${title} — thumbnail ${i + 1}`}
                      fill
                      className="object-cover group-hover/thumb:scale-105 transition-transform duration-200"
                      sizes="20vw"
                    />
                  )}
                  {item.isVideoThumb && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <div className="w-8 h-8 bg-[#E86517] rounded-full flex items-center justify-center">
                        <Play size={14} className="text-white ml-0.5" fill="white" />
                      </div>
                    </div>
                  )}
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
      {slides.length > 1 && (
        <div className="flex gap-2 mt-2 overflow-x-auto pb-1 md:hidden scrollbar-thin">
          {/* Video thumbnail first */}
          {videoSlide?.type === 'video' && (
            <button
              onClick={() => setActiveIsVideo(true)}
              className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                activeIsVideo
                  ? 'border-[#E86517] opacity-100'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
              aria-label="Video"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={videoSlide.thumbnailUrl}
                alt={`${title} — video`}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <Play size={12} className="text-white ml-0.5" fill="white" />
              </div>
            </button>
          )}
          {/* Image thumbnails */}
          {slides.map((slide, i) => {
            if (slide.type === 'video') return null
            return (
              <button
                key={i}
                onClick={() => {
                  setActiveIsVideo(false)
                  setActiveIndex(i)
                }}
                className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                  !activeIsVideo && i === activeIndex
                    ? 'border-[#E86517] opacity-100'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
                aria-label={`Slika ${i + 1}`}
              >
                <Image
                  src={slide.url}
                  alt={`${title} — thumbnail ${i + 1}`}
                  fill
                  className="object-cover"
                  sizes="64px"
                />
              </button>
            )
          })}
        </div>
      )}

      {/* Lightbox — only for image slides */}
      {lightboxOpen && slides[lightboxIndex]?.type === 'image' && (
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
            {imageSlidesForLightbox.findIndex((x) => x.originalIndex === lightboxIndex) + 1} / {imageSlidesForLightbox.length}
          </span>

          {imageSlidesForLightbox.length > 1 && (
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
              src={(slides[lightboxIndex] as { type: 'image'; url: string }).url}
              alt={`${title} — slika ${lightboxIndex + 1}`}
              fill
              className="object-contain"
              sizes="100vw"
            />
          </div>

          {imageSlidesForLightbox.length > 1 && (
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
