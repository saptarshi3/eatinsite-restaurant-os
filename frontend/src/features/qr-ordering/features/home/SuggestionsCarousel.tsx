import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ImageWithPlaceholder } from '@/features/qr-ordering/components/ui/ImageWithPlaceholder';
import { Skeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { VegNonVegMark } from '@/features/qr-ordering/components/ui/VegNonVegMark';
import { cn } from '@/features/qr-ordering/lib/cn';
import { formatCurrency } from '@/features/qr-ordering/lib/currency';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import type { MenuItem, RestaurantBranding } from '@/features/qr-ordering/types/api';

export interface SuggestionsCarouselProps {
  items?: MenuItem[];
  isLoading: boolean;
  isError: boolean;
  branding: RestaurantBranding;
}

export function SuggestionsCarousel({
  items,
  isLoading,
  isError,
  branding,
}: SuggestionsCarouselProps) {
  if (isError) {
    return null;
  }

  if (isLoading) {
    return (
      <section aria-label="Recommended dishes" className="space-y-3">
        <div className="flex items-center justify-between px-5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="flex gap-3 overflow-hidden px-5">
          {[0, 1, 2].map((idx) => (
            <div key={idx} aria-hidden="true" className="w-[164px] shrink-0 space-y-2.5">
              <Skeleton className="aspect-[4/3] w-full" rounded="card" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <section aria-label="Recommended dishes" className="space-y-3">
      <div className="flex items-center justify-between px-5">
        <h2 className="font-display text-17 font-semibold text-qr-ink-primary">Recommended</h2>

        <Link
          to="/qr/menu"
          onClick={() => triggerHaptic(6)}
          className="inline-flex min-h-[36px] items-center gap-0.5 pl-2 text-13 font-medium text-qr-accent-ink transition-opacity hover:opacity-80"
        >
          <span>Full menu</span>
          <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
        </Link>
      </div>

      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1">
        {items.map((item) => {
          const unavailable = item.soldOut || !item.available;
          const formattedPrice = formatCurrency(item.price, {
            currencyCode: branding.currencyCode,
            locale: branding.currencyLocale,
          });

          return (
            <Link
              key={item.id}
              to={`/qr/item/${encodeURIComponent(item.id)}`}
              onClick={() => triggerHaptic(6)}
              className={cn(
                'group w-[164px] shrink-0 snap-start rounded-qr-card',
                'transition-transform duration-150 active:scale-[0.98]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qr-accent focus-visible:ring-offset-2 focus-visible:ring-offset-qr-canvas',
              )}
            >
              <div className="relative overflow-hidden rounded-qr-card border border-qr-hairline bg-qr-surface-2">
                <ImageWithPlaceholder
                  src={item.imageUrl}
                  alt={item.name}
                  aspectRatio="4/3"
                  className={cn(
                    'transition-transform duration-300 group-hover:scale-[1.03]',
                    unavailable && 'opacity-55 grayscale-[30%]',
                  )}
                />
                {unavailable && (
                  <span className="absolute bottom-2 left-2 rounded-qr-control bg-qr-ink-primary/85 px-2 py-0.5 text-[11px] font-medium text-qr-ink-inverse backdrop-blur-sm">
                    {item.soldOut ? 'Sold out' : 'Unavailable'}
                  </span>
                )}
              </div>

              <div className="mt-2 space-y-1 px-0.5">
                <div className="flex items-start gap-1.5">
                  <VegNonVegMark dietary={item.dietary} size="sm" className="mt-[3px] shrink-0" />
                  <p className="line-clamp-2 text-13 font-medium leading-snug text-qr-ink-primary">
                    {item.name}
                  </p>
                </div>
                <p className="pl-[18px] text-13 font-semibold tabular-nums text-qr-ink-secondary">
                  {formattedPrice}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
