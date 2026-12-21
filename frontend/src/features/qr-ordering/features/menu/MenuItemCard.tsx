import type { MouseEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Minus, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ImageWithPlaceholder } from '@/features/qr-ordering/components/ui/ImageWithPlaceholder';
import { VegNonVegMark } from '@/features/qr-ordering/components/ui/VegNonVegMark';
import { cn } from '@/features/qr-ordering/lib/cn';
import { formatCurrency } from '@/features/qr-ordering/lib/currency';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';
import type { MenuItem, RestaurantBranding } from '@/features/qr-ordering/types/api';
import { HighlightText } from './HighlightText';
import { hasRequiredModifiers, isItemSoldOut } from './menuHelpers';
import { SpiceIndicator } from './SpiceIndicator';

export interface MenuItemCardProps {
  item: MenuItem;
  branding: RestaurantBranding;
  quantity: number;
  orderingLocked: boolean;
  isPending?: boolean;
  variant?: 'list' | 'grid';
  highlightQuery?: string;
  onAdd: (item: MenuItem, event: MouseEvent<HTMLElement>) => void;
  onQuantityChange: (item: MenuItem, nextQuantity: number) => void;
}

function isBestsellerItem(item: MenuItem): boolean {
  if (item.featured) return true;
  return item.tags?.some((tag) => /best\s*seller|popular|signature/i.test(tag)) ?? false;
}

export function MenuItemCard({
  item,
  branding,
  quantity,
  orderingLocked,
  isPending = false,
  variant = 'list',
  highlightQuery,
  onAdd,
  onQuantityChange,
}: MenuItemCardProps) {
  const soldOut = isItemSoldOut(item);
  const requiresCustomization = hasRequiredModifiers(item);
  const bestseller = isBestsellerItem(item);
  const formattedPrice = formatCurrency(item.price, {
    currencyCode: branding.currencyCode,
    locale: branding.currencyLocale,
  });

  const queryTrimmed = highlightQuery?.trim().toLowerCase() ?? '';
  const matchedTag =
    queryTrimmed.length > 0
      ? item.tags?.find((tag) => tag.toLowerCase().includes(queryTrimmed))
      : undefined;

  const disabled = orderingLocked || isPending;
  const isTrashAtMin = quantity === 1;

  const floatingAddControl = soldOut ? (
    <span
      aria-disabled="true"
      className={cn(
        'relative z-10 inline-flex h-9 min-w-[92px] select-none items-center justify-center rounded-[10px] border border-qr-hairline bg-qr-surface-2 px-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-qr-ink-muted shadow-qr-card',
      )}
    >
      Sold out
    </span>
  ) : (
    <AnimatePresence mode="wait" initial={false}>
      {quantity > 0 ? (
        <motion.div
          key="stepper"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={SNAPPY_SPRING}
          role="group"
          aria-label={item.name}
          className={cn(
            'relative z-10 inline-flex h-9 min-w-[96px] items-center justify-between rounded-[10px] border border-qr-hairline-strong bg-qr-surface shadow-qr-elevated',
            disabled && 'opacity-55',
          )}
        >
          <button
            type="button"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic(8);
              onQuantityChange(item, Math.max(0, quantity - 1));
            }}
            aria-label={isTrashAtMin ? `Remove ${item.name}` : `Decrease ${item.name}`}
            className="flex h-9 w-8 items-center justify-center rounded-l-[10px] text-qr-accent-ink transition-colors hover:bg-qr-accent-soft disabled:pointer-events-none"
          >
            {isTrashAtMin ? (
              <Trash2 className="h-3.5 w-3.5 text-qr-semantic-danger" />
            ) : (
              <Minus className="h-3.5 w-3.5 stroke-[2.25]" />
            )}
          </button>

          <span className="min-w-[24px] text-center tabular-nums text-[13px] font-semibold text-qr-accent-ink">
            {quantity}
          </span>

          <button
            type="button"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic(8);
              onQuantityChange(item, quantity + 1);
            }}
            aria-label={`Increase ${item.name}`}
            className="flex h-9 w-8 items-center justify-center rounded-r-[10px] text-qr-accent-ink transition-colors hover:bg-qr-accent-soft disabled:pointer-events-none"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.25]" />
          </button>
        </motion.div>
      ) : (
        <motion.button
          key="add-btn"
          type="button"
          whileTap={disabled ? undefined : { scale: 0.94 }}
          transition={SNAPPY_SPRING}
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            triggerHaptic(8);
            onAdd(item, e);
          }}
          aria-label={
            requiresCustomization ? `Customize and add ${item.name}` : `Add ${item.name} to cart`
          }
          className={cn(
            'relative z-10 inline-flex h-9 min-w-[92px] items-center justify-center rounded-[10px] border border-qr-hairline-strong bg-qr-surface px-4 text-[12px] font-semibold uppercase tracking-[0.04em] text-qr-accent-ink shadow-qr-elevated transition-colors',
            'hover:border-qr-accent/45 hover:bg-qr-accent-soft disabled:pointer-events-none disabled:opacity-45',
          )}
        >
          Add
        </motion.button>
      )}
    </AnimatePresence>
  );

  if (variant === 'grid') {
    return (
      <article
        className={cn(
          'flex h-full flex-col transition-opacity',
          soldOut && 'opacity-70 saturate-50',
        )}
      >
        <div className="relative">
          <Link to={`/qr/item/${item.id}`} className="group block focus-visible:rounded-[14px]">
            <ImageWithPlaceholder
              src={item.imageUrl}
              alt={item.name}
              aspectRatio="4/3"
              className="w-full rounded-[14px] border border-qr-hairline"
              imgClassName={cn(
                'transition-transform duration-300 group-hover:scale-[1.03]',
                soldOut && 'grayscale',
              )}
            />
          </Link>

          <div className="absolute bottom-2 right-2 flex flex-col items-end">
            {floatingAddControl}
          </div>
        </div>

        <Link
          to={`/qr/item/${item.id}`}
          className="mt-2.5 flex flex-1 flex-col gap-1 focus-visible:rounded-qr-control"
        >
          <div className="flex items-center gap-1.5">
            <VegNonVegMark dietary={item.dietary} />
            {bestseller && (
              <span className="text-[11px] font-semibold text-qr-gold-ink">Bestseller</span>
            )}
            {item.spiceLevel > 0 && <SpiceIndicator level={item.spiceLevel} />}
          </div>

          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-qr-ink-primary">
            <HighlightText text={item.name} query={highlightQuery} />
          </h3>

          <div className="flex items-baseline justify-between gap-2 pt-0.5">
            <span className="tabular-nums text-[14px] font-semibold text-qr-ink-primary">
              {formattedPrice}
            </span>
            {requiresCustomization && !soldOut && quantity === 0 && (
              <span className="text-[11px] font-medium text-qr-ink-muted">Customisable</span>
            )}
          </div>

          {item.description && (
            <p className="line-clamp-2 text-[12px] leading-relaxed text-qr-ink-secondary">
              <HighlightText text={item.description} query={highlightQuery} />
            </p>
          )}
        </Link>
      </article>
    );
  }

  return (
    <article
      className={cn(
        'flex items-start justify-between gap-4 border-b border-qr-hairline py-5 transition-opacity last:border-b-0',
        soldOut && 'opacity-70 saturate-50',
      )}
    >
      <Link
        to={`/qr/item/${item.id}`}
        className="flex min-w-0 flex-1 flex-col focus-visible:rounded-qr-control"
      >
        {/* Subtle inline dietary & metadata line */}
        <div className="flex flex-wrap items-center gap-2">
          <VegNonVegMark dietary={item.dietary} />
          {bestseller && (
            <span className="text-[12px] font-semibold text-qr-gold-ink">Bestseller</span>
          )}
          {item.spiceLevel > 0 && <SpiceIndicator level={item.spiceLevel} />}
          {item.prepTimeMinutes != null && item.prepTimeMinutes > 0 && (
            <span className="inline-flex items-center gap-1 text-[12px] text-qr-ink-muted">
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span className="tabular-nums">{item.prepTimeMinutes}m</span>
            </span>
          )}
          {soldOut && (
            <span className="text-[12px] font-medium text-qr-ink-muted">Currently unavailable</span>
          )}
        </div>

        {/* Title */}
        <h3 className="mt-1.5 text-[16px] font-semibold leading-snug text-qr-ink-primary">
          <HighlightText text={item.name} query={highlightQuery} />
        </h3>

        {/* Inline price directly below title */}
        <p className="mt-1 tabular-nums text-[15px] font-semibold text-qr-ink-primary">
          {formattedPrice}
        </p>

        {/* Concise 2-line muted description */}
        {item.description && (
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-qr-ink-secondary">
            <HighlightText text={item.description} query={highlightQuery} />
          </p>
        )}

        {/* Only show matched tag during active search */}
        {matchedTag && (
          <p className="mt-1.5 text-[12px] font-medium text-qr-accent-ink">
            Matches #<HighlightText text={matchedTag} query={highlightQuery} />
          </p>
        )}
      </Link>

      {/* Right column: crisp 1:1 photo with overlapping floating ADD / stepper pill */}
      <div className="flex w-[112px] shrink-0 flex-col items-center">
        <Link
          to={`/qr/item/${item.id}`}
          aria-label={`View details for ${item.name}`}
          className="block rounded-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qr-accent"
        >
          <ImageWithPlaceholder
            src={item.imageUrl}
            alt={item.name}
            aspectRatio="square"
            className="h-[112px] w-[112px] rounded-[14px] border border-qr-hairline"
            imgClassName={soldOut ? 'grayscale' : undefined}
          />
        </Link>

        <div className="-mt-4 flex flex-col items-center">
          {floatingAddControl}
          {requiresCustomization && !soldOut && quantity === 0 && (
            <span className="mt-1 text-[11px] font-medium text-qr-ink-muted">Customisable</span>
          )}
        </div>
      </div>
    </article>
  );
}
