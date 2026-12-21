import { useEffect, useState, type FormEvent } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type PanInfo,
  type ValueAnimationTransition,
} from 'framer-motion';
import {
  AlertTriangle,
  Check,
  MessageSquarePlus,
  Pencil,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { ImageWithPlaceholder } from '@/features/qr-ordering/components/ui/ImageWithPlaceholder';
import { Stepper } from '@/features/qr-ordering/components/ui/Stepper';
import { VegNonVegMark } from '@/features/qr-ordering/components/ui/VegNonVegMark';
import {
  getAddedByDisplay,
  getItemWarnings,
  hasCartItemPriceChanged,
  isCartItemUnavailable,
  isUnavailabilityWarning,
  useFormatMoney,
} from '@/features/qr-ordering/features/cart/cartUtils';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';
import type { CartItem, CartWarning } from '@/features/qr-ordering/types/api';

export interface CartItemRowProps {
  item: CartItem;
  cartWarnings?: CartWarning[];
  readOnly: boolean;
  isBusy?: boolean;
  onQuantityChange: (item: CartItem, nextQuantity: number) => void;
  onSaveNotes: (item: CartItem, notes: string) => Promise<void> | void;
  onDelete: (item: CartItem) => void;
  onAcknowledgeWarning: (item: CartItem) => void;
  acknowledged?: boolean;
}

const SWIPE_DELETE_THRESHOLD = -84;
const SWIPE_REVEAL_THRESHOLD = -36;
const SWIPE_REVEAL_OFFSET = -92;
const SPRING_ANIM = SNAPPY_SPRING as ValueAnimationTransition<number>;

export function CartItemRow({
  item,
  cartWarnings,
  readOnly,
  isBusy = false,
  onQuantityChange,
  onSaveNotes,
  onDelete,
  onAcknowledgeWarning,
  acknowledged = false,
}: CartItemRowProps) {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const formatMoney = useFormatMoney();
  const dragX = useMotionValue(0);

  const [isEditingNote, setIsEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(item.notes ?? '');
  const [isSavingNote, setIsSavingNote] = useState(false);

  useEffect(() => {
    if (!isEditingNote) {
      setNoteDraft(item.notes ?? '');
    }
  }, [item.notes, isEditingNote]);

  useEffect(() => {
    if (readOnly) {
      animate(dragX, 0, SPRING_ANIM);
    }
  }, [readOnly, dragX]);

  const unavailable = isCartItemUnavailable(item);
  const priceChanged = hasCartItemPriceChanged(item);
  const itemWarnings = getItemWarnings(item, cartWarnings);
  const hasBlockingWarning = unavailable || itemWarnings.some((w) => isUnavailabilityWarning(w));
  const showWarningBanner =
    hasBlockingWarning || (!acknowledged && (priceChanged || itemWarnings.length > 0));

  const addedBy = getAddedByDisplay(item.addedBy);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (readOnly || isBusy) {
      animate(dragX, 0, SPRING_ANIM);
      return;
    }

    if (info.offset.x <= SWIPE_DELETE_THRESHOLD || info.velocity.x <= -480) {
      triggerHaptic([10, 20]);
      onDelete(item);
      return;
    }

    if (info.offset.x <= SWIPE_REVEAL_THRESHOLD) {
      triggerHaptic(6);
      animate(dragX, SWIPE_REVEAL_OFFSET, SPRING_ANIM);
      return;
    }

    animate(dragX, 0, SPRING_ANIM);
  };

  const handleNoteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (readOnly || isSavingNote) return;
    setIsSavingNote(true);
    try {
      await onSaveNotes(item, noteDraft.trim());
      setIsEditingNote(false);
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleFixCart = () => {
    triggerHaptic(8);
    if (hasBlockingWarning) {
      onDelete(item);
    } else {
      onAcknowledgeWarning(item);
    }
  };

  const warningText = (() => {
    if (unavailable) {
      return 'This dish is no longer available. Remove it to proceed with your order.';
    }
    if (itemWarnings.length > 0) {
      return itemWarnings.map((w) => w.message).join(' · ');
    }
    if (priceChanged && item.originalPrice != null) {
      return `Price updated from ${formatMoney(item.originalPrice)} to ${formatMoney(item.unitPrice)}.`;
    }
    return '';
  })();

  return (
    <div className="relative overflow-hidden">
      {/* Revealed swipe-left delete action */}
      {!readOnly && (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 flex w-24 items-center justify-end bg-qr-semantic-danger pr-4 text-white"
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              triggerHaptic(10);
              onDelete(item);
            }}
            className="flex flex-col items-center justify-center gap-0.5 rounded-qr-control p-2 text-12 font-medium"
          >
            <Trash2 className="h-4 w-4" />
            <span>Remove</span>
          </button>
        </div>
      )}

      {/* Foreground swipeable row */}
      <motion.article
        layout={!prefersReducedMotion}
        style={{ x: dragX }}
        drag={readOnly || prefersReducedMotion ? false : 'x'}
        dragConstraints={{ left: -104, right: 0 }}
        dragElastic={{ left: 0.2, right: 0.04 }}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        className={cn(
          'relative bg-qr-surface px-4 py-3.5 transition-colors',
          unavailable && 'bg-semantic-danger-soft/20',
        )}
      >
        <div className="flex items-start gap-3">
          {item.imageUrl && (
            <ImageWithPlaceholder
              src={item.imageUrl}
              alt={item.name}
              className="h-14 w-14 shrink-0 rounded-qr-control"
            />
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-1.5">
                  {item.dietary && (
                    <VegNonVegMark dietary={item.dietary} size="sm" className="mt-1 shrink-0" />
                  )}
                  <h3
                    className={cn(
                      'text-14 font-medium leading-snug',
                      unavailable ? 'text-qr-ink-muted line-through' : 'text-qr-ink-primary',
                    )}
                  >
                    {item.name}
                  </h3>
                </div>

                {item.selectedModifiers && item.selectedModifiers.length > 0 && (
                  <p className="mt-0.5 pl-[18px] text-12 leading-snug text-qr-ink-muted">
                    {item.selectedModifiers.map((m) => m.optionName).join(', ')}
                  </p>
                )}

                {priceChanged && item.originalPrice != null ? (
                  <p className="mt-1 pl-[18px] tabular-nums text-12 text-qr-ink-muted">
                    <span className="line-through">
                      {formatMoney(item.originalPrice * item.quantity)}
                    </span>
                    <span className="ml-1.5 text-qr-ink-secondary">
                      {formatMoney(item.unitPrice)} each
                    </span>
                  </p>
                ) : (
                  item.quantity > 1 && (
                    <p className="mt-0.5 pl-[18px] tabular-nums text-12 text-qr-ink-muted">
                      {formatMoney(item.unitPrice)} each
                    </p>
                  )
                )}
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <Stepper
                  value={item.quantity}
                  min={0}
                  max={99}
                  showTrashAtMin
                  size="sm"
                  disabled={readOnly || isBusy}
                  ariaLabelPrefix={item.name}
                  onChange={(next) => {
                    animate(dragX, 0, SPRING_ANIM);
                    if (next <= 0) {
                      onDelete(item);
                    } else {
                      onQuantityChange(item, next);
                    }
                  }}
                />
                <p className="tabular-nums text-14 font-medium text-qr-ink-primary">
                  {formatMoney(item.lineTotal)}
                </p>
              </div>
            </div>

            {/* Co-diner attribution chip (shown only when backend provides addedBy) */}
            {addedBy && (
              <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-qr-surface-2 px-2 py-0.5 text-11 text-qr-ink-secondary">
                {addedBy.avatarUrl ? (
                  <img
                    src={addedBy.avatarUrl}
                    alt={addedBy.label}
                    className="h-3.5 w-3.5 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-qr-surface text-[10px] font-medium text-qr-ink-primary">
                    {addedBy.initial}
                  </span>
                )}
                <span className="max-w-[140px] truncate">{addedBy.label}</span>
              </div>
            )}

            {/* Inline per-item notes */}
            <div className="mt-1.5">
              {isEditingNote ? (
                <form onSubmit={(e) => void handleNoteSubmit(e)} className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={noteDraft}
                    maxLength={240}
                    autoFocus
                    disabled={readOnly || isSavingNote}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setIsEditingNote(false);
                        setNoteDraft(item.notes ?? '');
                      }
                    }}
                    placeholder="Kitchen note for this dish (e.g. less spicy)"
                    aria-label={`Cooking note for ${item.name}`}
                    className="w-full rounded-qr-control border border-qr-hairline-strong bg-qr-surface-2 px-3 py-2 text-[16px] text-qr-ink-primary placeholder:text-qr-ink-muted focus:border-qr-accent focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isSavingNote}
                      onClick={() => {
                        setIsEditingNote(false);
                        setNoteDraft(item.notes ?? '');
                      }}
                      leftIcon={<X className="h-3.5 w-3.5" />}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      loading={isSavingNote}
                      leftIcon={<Check className="h-3.5 w-3.5" />}
                    >
                      Save
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-1">
                  {item.notes ? (
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => setIsEditingNote(true)}
                      className={cn(
                        'inline-flex min-h-[36px] max-w-full items-center gap-1.5 rounded-qr-control bg-qr-surface-2 px-2.5 py-1 text-left text-12 text-qr-ink-secondary transition-colors',
                        !readOnly && 'hover:text-qr-ink-primary',
                      )}
                    >
                      <Pencil className="h-3 w-3 shrink-0 text-qr-ink-muted" aria-hidden="true" />
                      <span className="truncate">&ldquo;{item.notes}&rdquo;</span>
                    </button>
                  ) : (
                    !readOnly && (
                      <>
                        <button
                          type="button"
                          onClick={() => setIsEditingNote(true)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-qr-control px-1.5 text-12 font-medium text-qr-ink-muted transition-colors hover:text-qr-ink-primary"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add note</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/item/${encodeURIComponent(item.menuItemId)}?cartItemId=${encodeURIComponent(item.id)}`,
                            )
                          }
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-qr-control px-1.5 text-12 font-medium text-qr-ink-secondary transition-colors hover:text-qr-ink-primary"
                        >
                          <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                          <span>Customize</span>
                        </button>
                      </>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Inline per-item warning banner */}
        {showWarningBanner && warningText && (
          <div
            role="alert"
            className={cn(
              'mt-3 flex items-center justify-between gap-3 rounded-qr-control border px-3 py-2',
              hasBlockingWarning
                ? 'border-semantic-danger/25 bg-semantic-danger-soft/50'
                : 'border-semantic-warning/25 bg-semantic-warning-soft/50',
            )}
          >
            <div className="flex min-w-0 items-start gap-2">
              <AlertTriangle
                className={cn(
                  'mt-0.5 h-3.5 w-3.5 shrink-0',
                  hasBlockingWarning ? 'text-qr-semantic-danger' : 'text-qr-semantic-warning',
                )}
                aria-hidden="true"
              />
              <p className="text-12 leading-snug text-qr-ink-primary">{warningText}</p>
            </div>
            {!readOnly && (
              <Button
                size="sm"
                variant={hasBlockingWarning ? 'danger' : 'secondary'}
                onClick={handleFixCart}
                className="shrink-0 px-3 text-12"
              >
                Fix cart
              </Button>
            )}
          </div>
        )}
      </motion.article>
    </div>
  );
}
