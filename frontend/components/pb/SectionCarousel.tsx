'use client'
import {cn} from '@/lib/utils'
import {PbCarouselSection} from '@/types'
import {EmblaCarouselType, EmblaOptionsType} from 'embla-carousel'
import Accessibility from 'embla-carousel-accessibility'
import Autoplay from 'embla-carousel-autoplay'
import useEmblaCarousel from 'embla-carousel-react'
import {useIntersectionObserver} from 'hamo'
import {useEffect, useRef, useState} from 'react'
import {Image as SanityImageType} from 'sanity'
import {useAccessibility} from '../events/EventsCarouselAccessibility'
import {DotButton, useDotButton} from '../events/EventsCarouselDotButton'
import IconArrowRight from '../icons/IconArrowRight'
import ImageBasic from '../shared/ImageBasic'
import SiteWidth from '../shared/SiteWidth'
import ToneOverlays from '../shared/ToneOverlays'
import BlockQuote from './BlockQuote'
import BlockText from './BlockText'
import {SanityVisualEditingPath, useSanityDataAttribute} from './SanityVisualEditingContext'

type PbCarouselSlide = NonNullable<PbCarouselSection['slides']>[number]

function useSlidesInView(emblaApi: EmblaCarouselType | undefined) {
  const [slidesInView, setSlidesInView] = useState<number[]>([])

  useEffect(() => {
    if (!emblaApi) return

    const updateSlidesInView = () => {
      setSlidesInView(emblaApi.slidesInView())
    }

    updateSlidesInView()
    emblaApi.on('slidesinview', updateSlidesInView).on('reinit', updateSlidesInView)
  }, [emblaApi])

  return slidesInView
}

export default function SectionCarousel({
  section,
  isFirst,
}: {
  section: PbCarouselSection
  isFirst: boolean
}) {
  const {slides} = section
  const {path: sectionPath} = useSanityDataAttribute()
  const [setInViewRef, intersection] = useIntersectionObserver()
  const hasStartedAutoplay = useRef(false)

  const options: EmblaOptionsType = {
    loop: true,
    align: () => 1,
    inViewThreshold: 1,
    breakpoints: {
      '(prefers-reduced-motion: reduce)': {duration: 0},
    },
  }

  const [emblaRef, emblaApi] = useEmblaCarousel(options, [
    Accessibility({
      announceChanges: true,
      rootNode: (emblaRoot) => emblaRoot.parentElement,
    }),
    Autoplay({
      delay: 3000,
    }),
  ])

  const {selectedIndex, scrollSnaps, onDotButtonClick} = useDotButton(emblaApi)
  const slidesInView = useSlidesInView(emblaApi)

  useAccessibility(emblaApi)

  useEffect(() => {
    if (!emblaApi || !intersection?.isIntersecting || hasStartedAutoplay.current) return
    hasStartedAutoplay.current = true
    emblaApi.plugins().autoplay?.play()
  }, [emblaApi, intersection?.isIntersecting])

  // Skip if no slides yet
  if (!slides || slides.length === 0) {
    return null
  }

  return (
    <SiteWidth className="relative">
      <div className="embla" ref={setInViewRef}>
        <div className="embla__viewport" ref={emblaRef}>
          <div className="embla__container flex -ml-gut touch-pan-y touch-pinch-zoom select-none cursor-grab active:cursor-grabbing">
            {slides?.map((slide, index) => (
              <SanityVisualEditingPath
                key={slide._key}
                path={[...sectionPath, 'slides', {_key: slide._key}]}
              >
                <CarouselSlide
                  slide={slide}
                  isActive={slidesInView.includes(index) || index === selectedIndex}
                  priority={isFirst && index < 3}
                  onClick={() => {
                    if (!emblaApi) return
                    if (index === selectedIndex) {
                      emblaApi.goToPrev()
                    } else {
                      emblaApi.goTo(index)
                    }
                  }}
                />
              </SanityVisualEditingPath>
            ))}
          </div>
        </div>

        <div className="mt-gut">
          {scrollSnaps.length > 1 &&
            (scrollSnaps.length > 10 ? (
              <div className="flex items-center gap-8 xl:gap-10">
                <button
                  type="button"
                  onClick={() => emblaApi?.goToPrev()}
                  aria-label="Previous slide"
                  className="bg-bg-subtle corner p-4 size-22 flex items-center justify-center"
                >
                  <IconArrowRight className="rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={() => emblaApi?.goToNext()}
                  aria-label="Next slide"
                  className="bg-bg-subtle corner p-4 size-22 flex items-center justify-center"
                >
                  <IconArrowRight />
                </button>
              </div>
            ) : (
              <div className="embla__dots">
                {scrollSnaps.map((_, index) => (
                  <DotButton
                    key={index}
                    onClick={() => onDotButtonClick(index)}
                    className={cn(
                      'embla__dot',
                      'size-10 xl:size-12 rounded-full border-sage-800 border',
                      index === selectedIndex && 'current',
                    )}
                  />
                ))}
              </div>
            ))}
        </div>

        <div className="embla__live-region visually-hidden" />
      </div>
    </SiteWidth>
  )
}

function CarouselSlide({
  slide,
  isActive,
  priority,
  onClick,
}: {
  slide: PbCarouselSlide
  isActive: boolean
  priority: boolean
  onClick: () => void
}) {
  const {getDataAttribute} = useSanityDataAttribute()
  const {yAlignment, slideBlocks, slideWidthDesktop} = slide

  return (
    <div
      data-sanity={getDataAttribute()}
      data-sanity-drag-disable
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('a, button')) return
        onClick()
      }}
      className={`embla__slide grow-0 shrink-0 basis-10/12 md:basis-${slideWidthDesktop > 5 ? 9 : 6}/12 lg:basis-${slideWidthDesktop}/12 min-w-0 pl-gut`}
    >
      <div
        className={cn(
          'h-full flex flex-col gap-gut-50',
          yAlignment === 'self-start' && 'justify-start',
          yAlignment === 'self-center' && 'justify-center',
          yAlignment === 'self-end' && 'justify-end',
        )}
      >
        {slideBlocks?.map((block) => (
          <div key={block._key}>
            {block._type === 'pbBlockText' ? (
              <BlockText block={block} />
            ) : block._type === 'imageBasic' ? (
              <div className="relative group">
                <ImageBasic
                  image={block.image as SanityImageType}
                  alt={block.image?.alt || ''}
                  sizes="100vw"
                  ratio={block.imageCrop || 0}
                  maxDimension={1000}
                  priority={priority}
                  className={cn(
                    'transition-all duration-300',
                    isActive && 'brightness-110 contrast-110',
                  )}
                />
                <ToneOverlays
                  colorTone="green"
                  className={cn('transition-opacity duration-300', isActive && 'opacity-0')}
                />
              </div>
            ) : block._type === 'pbBlockQuote' ? (
              <BlockQuote block={block} />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}
