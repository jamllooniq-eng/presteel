import React, { useState, useEffect, useCallback } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ShoppingBag, Truck } from 'lucide-react';
import { getOptimizedImageUrl } from '../../lib/image';

interface ProductGalleryProps {
  images?: string[];
  mainImage: string;
  title: string;
  price?: number;
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({
  images = [],
  mainImage,
  title,
  price,
}) => {
  // Deduplicate and filter non-empty images
  const allImages = Array.from(new Set([mainImage, ...images].filter(Boolean)));
  const total = allImages.length;

  // Embla configured with direction: 'rtl' only — matches the site's Arabic
  // layout so drag/swipe direction feels natural. No extra options beyond what's
  // needed, to keep this as simple and low-risk as possible.
  const [emblaRef, emblaApi] = useEmblaCarousel({
    direction: 'rtl',
    loop: false,
  });

  const [selectedIndex, setSelectedIndex] = useState(0);

  // All images use the same reduced quality (72 instead of 80) — a real,
  // measurable reduction in file size with no visible difference on a phone
  // screen. Every image loads normally; no selective eager/lazy logic, which
  // is what caused the smoothness regressions in earlier, more complex attempts.
  const proxiedUrls = allImages.map((img) =>
    getOptimizedImageUrl(img, { width: 800, quality: 72, fit: 'contain' })
  );

  // Keep React state in sync with Embla's own selected slide
  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    emblaApi.on('select', onSelect);
    onSelect();
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi]);

  const goToIndex = useCallback(
    (idx: number) => {
      emblaApi?.scrollTo(idx);
    },
    [emblaApi]
  );

  return (
    <div id="product-gallery" className="w-full max-w-[480px] mx-auto select-none space-y-3">
      {/* 1. Square 1:1 Image Box — Embla-powered sliding track */}
      <div className="relative w-full aspect-square bg-bone-light rounded-2xl border border-warm-border shadow-xs overflow-hidden group">
        {allImages.length > 0 ? (
          <div className="overflow-hidden h-full" ref={emblaRef} style={{ touchAction: 'pan-y' }}>
            <div className="flex h-full">
              {allImages.map((img, idx) => (
                <div key={img + idx} className="relative h-full shrink-0 grow-0 basis-full bg-bone-light/50">
                  <img
                    src={proxiedUrls[idx]}
                    alt={`${title} - صورة ${idx + 1}`}
                    fetchPriority={idx === 0 ? 'high' : 'auto'}
                    loading="eager"
                    referrerPolicy="no-referrer"
                    decoding="async"
                    draggable={false}
                    className="w-full h-full object-cover object-center transition-transform duration-300"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (img && target.src !== img) {
                        target.src = img;
                      }
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-ink-muted bg-bone-light">
            <ShoppingBag className="w-16 h-16 mb-2 opacity-30 text-walnut" />
            <span className="text-xs font-semibold">صورة المنتج غير متوفرة</span>
          </div>
        )}

        {/* Ultra-Soft & Translucent Frosted Floating Badge on Image */}
        {price !== undefined && price > 0 && (
          <div
            id="product-image-price-badge"
            className="absolute top-3 right-3 z-10 pointer-events-none inline-flex items-center gap-2 bg-white/75 backdrop-blur-md border border-white/60 text-ink shadow-[0_2px_10px_rgba(0,0,0,0.04)] px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full transition-all duration-300"
          >
            {/* Price section */}
            <div className="flex items-baseline gap-1">
              <span className="text-xs sm:text-sm font-bold text-ink tracking-tight font-display">
                {price.toLocaleString('en-US')}
              </span>
              <span className="text-[10px] sm:text-xs font-semibold text-ink-muted">
                د.ع
              </span>
            </div>

            {/* Subtle Vertical Hairline Divider */}
            <span className="w-px h-3 bg-ink/15 shrink-0" />

            {/* Soft Shipping text */}
            <div className="flex items-center gap-1 text-[11px] sm:text-xs font-medium text-ink-muted shrink-0">
              <Truck className="w-3.5 h-3.5 text-walnut/70 shrink-0" />
              <span>شامل التوصيل</span>
            </div>
          </div>
        )}

        {/* Clear & Prominent Dots Indicator */}
        {total > 1 && (
          <div
            className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center justify-center gap-1.5 z-10 pointer-events-auto bg-ink/30 backdrop-blur-md px-3 py-1.5 rounded-full"
            role="tablist"
            aria-label="صور المنتج"
          >
            {allImages.map((_, idx) => {
              const isActive = selectedIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`عرض الصورة ${idx + 1} من ${total}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    goToIndex(idx);
                  }}
                  className={`transition-all duration-300 cursor-pointer rounded-full p-0 border-none outline-none ${
                    isActive
                      ? 'w-5 h-1.5 bg-surface shadow-xs'
                      : 'w-1.5 h-1.5 bg-surface/60 hover:bg-surface'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Optional Thumbnail Preview Row for products with multiple images */}
      {total > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none justify-center">
          {allImages.map((img, idx) => {
            const isSelected = selectedIndex === idx;
            return (
              <button
                key={`thumb-${idx}`}
                type="button"
                onClick={() => goToIndex(idx)}
                className={`relative w-13 h-13 sm:w-15 sm:h-15 rounded-xl overflow-hidden border transition-all cursor-pointer shrink-0 ${
                  isSelected
                    ? 'border-walnut ring-2 ring-walnut/25 shadow-xs scale-102'
                    : 'border-warm-border/70 opacity-70 hover:opacity-100 hover:border-walnut/40'
                }`}
                aria-label={`انتقل للصورة ${idx + 1}`}
              >
                <img
                  src={proxiedUrls[idx]}
                  alt={`مصغرة ${idx + 1}`}
                  className="w-full h-full object-cover object-center"
                  loading="lazy"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
