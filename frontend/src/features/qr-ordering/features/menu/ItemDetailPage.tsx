import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { AlertTriangle, Check, ChevronLeft, Clock, Flame, Info, X } from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { isApiError } from '@/features/qr-ordering/api/client';
import { addCartItem, updateCartItem } from '@/features/qr-ordering/api/endpoints';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { ImageWithPlaceholder } from '@/features/qr-ordering/components/ui/ImageWithPlaceholder';
import { Skeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { Stepper } from '@/features/qr-ordering/components/ui/Stepper';
import { VegNonVegMark } from '@/features/qr-ordering/components/ui/VegNonVegMark';
import { cn } from '@/features/qr-ordering/lib/cn';
import { formatCurrency } from '@/features/qr-ordering/lib/currency';
import { sanitizeImageUrl } from '@/utils/safeUrl';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';
import { useCartStore } from '@/features/qr-ordering/store/cartStore';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { MenuItem, MenuModifierGroup, SelectedModifier } from '@/features/qr-ordering/types/api';
import { SessionLockBanner } from './SessionLockBanner';
import { SpiceIndicator } from './SpiceIndicator';
import { isItemSoldOut, isOrderingLocked } from './menuHelpers';
import { useCartQuery, useMenuQuery } from './useMenuAndCart';

const MAX_NOTES_LENGTH = 200;

function getEffectiveMin(group: MenuModifierGroup): number {
  return group.required ? Math.max(1, group.minSelect) : Math.max(0, group.minSelect);
}

function getSelectionHint(group: MenuModifierGroup): string {
  const min = getEffectiveMin(group);
  const max = Math.max(min, group.maxSelect);

  if (max === 1) {
    return min === 1 ? 'Choose 1' : 'Choose up to 1';
  }
  if (min > 0 && min === max) {
    return `Choose ${min}`;
  }
  if (min > 0) {
    return `Choose ${min}–${max}`;
  }
  return `Choose up to ${max}`;
}

export function ItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const editingCartItemId = searchParams.get('cartItemId');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();

  const branding = useSessionStore((s) => s.branding);
  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  const addToast = useUiStore((s) => s.addToast);
  const orderingLocked = isOrderingLocked(sessionStatus);

  const {
    data: menu,
    isLoading: isMenuLoading,
    isError: isMenuError,
    isFetching: isMenuFetching,
    refetch: refetchMenu,
  } = useMenuQuery();

  const item = useMemo<MenuItem | undefined>(() => {
    if (!menu?.categories || !id) return undefined;
    for (const cat of menu.categories) {
      const found = cat.items.find((entry) => entry.id === id);
      if (found) return found;
    }
    return undefined;
  }, [menu, id]);

  const { data: cart } = useCartQuery();
  const editingCartItem = useMemo(
    () => (editingCartItemId ? cart?.items.find((ci) => ci.id === editingCartItemId) : undefined),
    [cart, editingCartItemId],
  );

  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (editingCartItem) {
      const grouped: Record<string, string[]> = {};
      for (const mod of editingCartItem.selectedModifiers ?? []) {
        grouped[mod.groupId] = [...(grouped[mod.groupId] ?? []), mod.optionId];
      }
      setSelectedByGroup(grouped);
      setQuantity(editingCartItem.quantity);
      setNotes(editingCartItem.notes ?? '');
      return;
    }
    setSelectedByGroup({});
    setQuantity(1);
    setNotes('');
  }, [id, editingCartItem]);

  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 260], [0, 36]);
  const heroScale = useTransform(scrollY, [0, 260], [1, 1.05]);

  const navigateBack = useCallback(() => {
    triggerHaptic(6);
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/qr/menu', { replace: true });
    }
  }, [navigate]);

  const modifierGroups = useMemo(() => item?.modifierGroups ?? [], [item]);

  const toggleOption = useCallback((group: MenuModifierGroup, optionId: string) => {
    triggerHaptic(6);
    setSelectedByGroup((prev) => {
      const current = prev[group.id] ?? [];
      const exists = current.includes(optionId);
      const min = getEffectiveMin(group);
      const max = Math.max(1, group.maxSelect);

      if (max === 1) {
        if (exists && min === 0) {
          return { ...prev, [group.id]: [] };
        }
        return { ...prev, [group.id]: [optionId] };
      }

      if (exists) {
        return { ...prev, [group.id]: current.filter((x) => x !== optionId) };
      }

      if (current.length >= max) {
        return prev;
      }

      return { ...prev, [group.id]: [...current, optionId] };
    });
  }, []);

  const selectedModifiers = useMemo<SelectedModifier[]>(() => {
    const result: SelectedModifier[] = [];
    for (const group of modifierGroups) {
      const chosenIds = selectedByGroup[group.id] ?? [];
      for (const optionId of chosenIds) {
        const option = group.options.find((opt) => opt.id === optionId);
        if (!option) continue;
        result.push({
          groupId: group.id,
          groupName: group.name,
          optionId: option.id,
          optionName: option.name,
          priceDelta: option.priceDelta,
        });
      }
    }
    return result;
  }, [modifierGroups, selectedByGroup]);

  const allModifiersValid = useMemo(() => {
    for (const group of modifierGroups) {
      const chosenCount = (selectedByGroup[group.id] ?? []).length;
      const min = getEffectiveMin(group);
      const max = Math.max(min, group.maxSelect);
      if (chosenCount < min || chosenCount > max) {
        return false;
      }
    }
    return true;
  }, [modifierGroups, selectedByGroup]);

  const unitTotal = useMemo(() => {
    if (!item) return 0;
    const delta = selectedModifiers.reduce((sum, mod) => sum + mod.priceDelta, 0);
    return Math.max(0, item.price + delta);
  }, [item, selectedModifiers]);

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      if (!item) throw new Error('Dish not found');
      const trimmedNotes = notes.trim();
      const { token, sessionId } = useSessionStore.getState();

      if (!token || !sessionId) {
        const cartStore = useCartStore.getState();
        if (editingCartItem) {
          cartStore.removeLocalCartItem(editingCartItem.id);
        }
        return cartStore.addLocalCartItem({
          menuItem: item,
          quantity,
          notes: trimmedNotes.length > 0 ? trimmedNotes : undefined,
          selectedModifiers: selectedModifiers.length > 0 ? selectedModifiers : undefined,
        });
      }

      if (editingCartItem) {
        return updateCartItem(editingCartItem.id,{quantity,notes:trimmedNotes});
      }
      return addCartItem({
        menuItemId: item.id,
        quantity,
        notes: trimmedNotes.length > 0 ? trimmedNotes : undefined,
        selectedModifiers: selectedModifiers.length > 0 ? selectedModifiers : undefined,
      });
    },
    onSuccess: (serverCart) => {
      queryClient.setQueryData(['cart'], serverCart);
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      triggerHaptic(10);
      addToast({
        title: editingCartItem
          ? `Updated ${item?.name ?? 'dish'} in cart`
          : `Added ${item?.name ?? 'dish'} to cart`,
        description: quantity > 1 ? `Quantity: ${quantity}` : undefined,
        variant: 'success',
      });
      navigateBack();
    },
    onError: (error) => {
      const message = isApiError(error)
        ? error.model.message
        : error instanceof Error
          ? error.message
          : 'Please try again.';
      addToast({
        title: 'Could not add to cart',
        description: message,
        variant: 'danger',
      });
    },
  });

  const formatMoney = (amount: number) =>
    formatCurrency(amount, {
      currencyCode: branding.currencyCode,
      locale: branding.currencyLocale,
    });

  if (isMenuLoading) {
    return (
      <div className="min-h-[100dvh] bg-qr-canvas pb-28">
        <Skeleton className="aspect-[4/3] w-full rounded-none" />
        <div className="space-y-4 px-5 pt-5">
          <Skeleton className="h-5 w-24" rounded="full" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    );
  }

  if (isMenuError) {
    return (
      <div className="px-5 pt-safe">
        <div className="flex h-14 items-center">
          <button
            type="button"
            onClick={navigateBack}
            aria-label="Go back"
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-qr-ink-primary hover:bg-qr-surface-2"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>
        <ErrorState
          title="Can't reach the restaurant"
          message="We could not load this dish right now. Please try again."
          onRetry={() => void refetchMenu()}
          retrying={isMenuFetching}
        />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="px-5 pt-safe">
        <div className="flex h-14 items-center">
          <button
            type="button"
            onClick={navigateBack}
            aria-label="Go back"
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-qr-ink-primary hover:bg-qr-surface-2"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>
        <EmptyState
          title="Dish not found"
          description="This dish may have been removed from today's menu."
          actionLabel="Back to Menu"
          onAction={() => navigate('/qr/menu', { replace: true })}
        />
      </div>
    );
  }

  const soldOut = isItemSoldOut(item);
  const canSubmit =
    !soldOut && !orderingLocked && allModifiersValid && !addToCartMutation.isPending;

  const ctaLabel = soldOut
    ? 'Currently sold out'
    : orderingLocked
      ? 'Ordering paused'
      : !allModifiersValid
        ? `Select required options · ${formatMoney(unitTotal * quantity)}`
        : `Add to cart · ${formatMoney(unitTotal * quantity)}`;

  const safeImageUrl = sanitizeImageUrl(item.imageUrl);

  return (
    <div className="min-h-[100dvh] bg-qr-canvas pb-[calc(112px+var(--safe-bottom))]">
      {safeImageUrl ? (
        /* Hero Image with scroll parallax when dish photo exists */
        <div className="relative overflow-hidden bg-qr-surface-2">
          <motion.div
            style={prefersReducedMotion ? undefined : { y: heroY, scale: heroScale }}
            className="w-full"
          >
            <ImageWithPlaceholder
              src={safeImageUrl}
              alt={item.name}
              aspectRatio="4/3"
              priority
              imgClassName={soldOut ? 'grayscale opacity-80' : undefined}
            />
          </motion.div>

          {/* Subtle top gradient for legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/30 to-transparent"
          />

          {/* Floating back/close buttons */}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-[max(14px,var(--safe-top))]">
            <button
              type="button"
              onClick={navigateBack}
              aria-label="Go back"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-qr-surface/90 text-qr-ink-primary shadow-qr-card backdrop-blur-md transition-transform active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={navigateBack}
              aria-label="Close dish details"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-qr-surface/90 text-qr-ink-primary shadow-qr-card backdrop-blur-md transition-transform active:scale-95"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      ) : (
        /* Compact header bar when no dish photo exists (avoids giant blank rectangle) */
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-qr-hairline bg-qr-canvas/95 px-4 py-2.5 pt-[max(10px,var(--safe-top))] backdrop-blur-md">
          <button
            type="button"
            onClick={navigateBack}
            aria-label="Go back"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-qr-hairline bg-qr-surface text-qr-ink-primary transition-colors hover:bg-qr-surface-2 active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <span className="truncate px-3 text-13 font-medium text-qr-ink-secondary">
            Dish details
          </span>

          <button
            type="button"
            onClick={navigateBack}
            aria-label="Close dish details"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-qr-hairline bg-qr-surface text-qr-ink-primary transition-colors hover:bg-qr-surface-2 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Bottom-sheet content container */}
      <div
        className={cn(
          'bg-qr-canvas px-5',
          safeImageUrl
            ? 'relative -mt-5 rounded-t-qr-sheet border-t border-qr-hairline pt-6'
            : 'pt-5',
        )}
      >
        {orderingLocked && (
          <div className="mb-5">
            <SessionLockBanner sessionStatus={sessionStatus} />
          </div>
        )}

        {/* Dietary & quiet inline metadata */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] font-medium text-qr-ink-secondary">
          <VegNonVegMark dietary={item.dietary} showLabel size="md" />

          {soldOut && <span className="font-semibold text-qr-semantic-danger">Sold out</span>}

          {item.spiceLevel > 0 && (
            <span className="inline-flex items-center gap-1">
              <SpiceIndicator level={item.spiceLevel} showLabel />
            </span>
          )}

          {item.prepTimeMinutes != null && item.prepTimeMinutes > 0 && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-qr-ink-muted" aria-hidden="true" />
              <span className="tabular-nums">{item.prepTimeMinutes} min</span>
            </span>
          )}

          {item.calories != null && item.calories > 0 && (
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-qr-gold-ink" aria-hidden="true" />
              <span className="tabular-nums">{item.calories} kcal</span>
            </span>
          )}
        </div>

        {/* Name & Price */}
        <div className="mt-2.5 flex items-start justify-between gap-4">
          <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.015em] text-qr-ink-primary">
            {item.name}
          </h1>
          <div className="shrink-0 text-right">
            <p className="tabular-nums text-[18px] font-semibold text-qr-ink-primary">
              {formatMoney(item.price)}
            </p>
            {item.taxNote && <p className="mt-0.5 text-[11px] text-qr-ink-muted">{item.taxNote}</p>}
          </div>
        </div>

        {/* Description */}
        {item.description && (
          <p className="mt-2.5 text-[14px] leading-relaxed text-qr-ink-secondary">
            {item.description}
          </p>
        )}

        {/* Nutrition Tags */}
        {item.nutritionTags && item.nutritionTags.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {item.nutritionTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-qr-surface-2 px-2.5 py-1 text-[12px] font-medium text-qr-ink-secondary"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Allergens */}
        {item.allergens && item.allergens.length > 0 && (
          <div className="mt-4 flex items-start gap-2.5 rounded-qr-control border border-semantic-warning/25 bg-semantic-warning-soft/50 px-3.5 py-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-qr-semantic-warning"
              aria-hidden="true"
            />
            <div className="text-[12px] leading-snug text-qr-ink-primary">
              <span className="font-semibold">Allergens: </span>
              <span className="text-qr-ink-secondary">{item.allergens.join(', ')}</span>
            </div>
          </div>
        )}

        {/* Modifier Groups */}
        {modifierGroups.length > 0 && (
          <div className="mt-6 space-y-6 border-t border-qr-hairline pt-5">
            {modifierGroups.map((group) => {
              const selectedIds = selectedByGroup[group.id] ?? [];
              const min = getEffectiveMin(group);
              const max = Math.max(1, group.maxSelect);
              const isSingle = max === 1;
              const isSatisfied = selectedIds.length >= min && selectedIds.length <= max;

              return (
                <section
                  key={group.id}
                  aria-labelledby={`mod-group-${group.id}`}
                  className="space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2
                        id={`mod-group-${group.id}`}
                        className="text-[16px] font-semibold text-qr-ink-primary"
                      >
                        {group.name}
                      </h2>
                      <p className="text-[12px] text-qr-ink-secondary">{getSelectionHint(group)}</p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 text-[12px] font-medium',
                        group.required || min > 0
                          ? isSatisfied
                            ? 'text-qr-semantic-success'
                            : 'text-qr-accent-ink'
                          : 'text-qr-ink-muted',
                      )}
                    >
                      {group.required || min > 0
                        ? isSatisfied
                          ? 'Selected'
                          : 'Required'
                        : 'Optional'}
                    </span>
                  </div>

                  <div
                    role={isSingle ? 'radiogroup' : 'group'}
                    aria-labelledby={`mod-group-${group.id}`}
                    className="divide-y divide-qr-hairline overflow-hidden rounded-qr-card border border-qr-hairline bg-qr-surface"
                  >
                    {group.options.map((option) => {
                      const isSelected = selectedIds.includes(option.id);
                      const atMaxLimit = !isSingle && !isSelected && selectedIds.length >= max;
                      const optionDisabled =
                        !option.available || soldOut || orderingLocked || atMaxLimit;

                      const deltaText =
                        option.priceDelta > 0
                          ? `+${formatMoney(option.priceDelta)}`
                          : option.priceDelta < 0
                            ? `-${formatMoney(Math.abs(option.priceDelta))}`
                            : 'Included';

                      return (
                        <button
                          key={option.id}
                          type="button"
                          role={isSingle ? 'radio' : 'checkbox'}
                          aria-checked={isSelected}
                          disabled={optionDisabled}
                          onClick={() => toggleOption(group, option.id)}
                          className={cn(
                            'flex min-h-[50px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors',
                            isSelected ? 'bg-qr-accent-soft/65' : 'hover:bg-qr-surface-2/50',
                            optionDisabled && 'cursor-not-allowed opacity-45',
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              aria-hidden="true"
                              className={cn(
                                'flex h-[18px] w-[18px] shrink-0 items-center justify-center border transition-colors',
                                isSingle ? 'rounded-full' : 'rounded-[5px]',
                                isSelected
                                  ? 'border-qr-accent bg-qr-accent text-qr-accent-contrast'
                                  : 'border-qr-hairline-strong bg-qr-surface',
                              )}
                            >
                              {isSelected &&
                                (isSingle ? (
                                  <span className="h-2 w-2 rounded-full bg-accent-contrast" />
                                ) : (
                                  <Check className="h-3 w-3 stroke-[2.5]" />
                                ))}
                            </span>

                            {option.dietary && <VegNonVegMark dietary={option.dietary} />}

                            <div className="min-w-0">
                              <p className="truncate text-[14px] font-medium text-qr-ink-primary">
                                {option.name}
                              </p>
                              {!option.available && (
                                <p className="text-[12px] text-qr-ink-muted">Unavailable</p>
                              )}
                            </div>
                          </div>

                          <span
                            className={cn(
                              'shrink-0 tabular-nums text-[13px] font-medium',
                              option.priceDelta === 0 ? 'text-qr-ink-muted' : 'text-qr-ink-secondary',
                            )}
                          >
                            {deltaText}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Quantity & Kitchen Notes */}
        <div className="mt-6 space-y-5 border-t border-qr-hairline pt-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[15px] font-semibold text-qr-ink-primary">Quantity</p>
              <p className="text-[12px] text-qr-ink-secondary">Adjust portions for this dish</p>
            </div>
            <Stepper
              value={quantity}
              onChange={setQuantity}
              min={1}
              max={50}
              disabled={soldOut || orderingLocked}
              ariaLabelPrefix={item.name}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="kitchen-notes"
                className="text-[15px] font-semibold text-qr-ink-primary"
              >
                Kitchen instructions
              </label>
              <span className="tabular-nums text-[12px] text-qr-ink-muted">
                {notes.length}/{MAX_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              id="kitchen-notes"
              rows={3}
              maxLength={MAX_NOTES_LENGTH}
              value={notes}
              disabled={soldOut || orderingLocked}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="No onions, less spicy"
              className="w-full resize-none rounded-qr-control border border-qr-hairline-strong bg-qr-surface px-3.5 py-2.5 text-[15px] leading-relaxed text-qr-ink-primary placeholder:text-qr-ink-muted focus:border-qr-accent focus:outline-none disabled:opacity-50"
            />
            <p className="flex items-center gap-1.5 text-[12px] text-qr-ink-muted">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Requests are shared with the kitchen and accommodated where possible.</span>
            </p>
          </div>
        </div>
      </div>

      {/* Sticky Bottom CTA Bar */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={SNAPPY_SPRING}
        className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[430px] border-t border-qr-hairline bg-qr-surface/95 px-5 pt-3 backdrop-blur-md pb-[max(16px,var(--safe-bottom))]"
      >
        <Button
          size="lg"
          fullWidth
          disabled={!canSubmit}
          loading={addToCartMutation.isPending}
          onClick={() => addToCartMutation.mutate()}
        >
          <span className="tabular-nums font-semibold">{ctaLabel}</span>
        </Button>
      </motion.div>
    </div>
  );
}

export default ItemDetailPage;
