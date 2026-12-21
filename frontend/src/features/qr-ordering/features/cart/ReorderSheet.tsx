import { useEffect, useMemo, useState } from 'react';
import * as Checkbox from '@radix-ui/react-checkbox';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { isApiError } from '@/features/qr-ordering/api/client';
import { addCartItem, getSessionMenu } from '@/features/qr-ordering/api/endpoints';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { Sheet } from '@/features/qr-ordering/components/ui/Sheet';
import { ListRowSkeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { Stepper } from '@/features/qr-ordering/components/ui/Stepper';
import { VegNonVegMark } from '@/features/qr-ordering/components/ui/VegNonVegMark';
import { ReadOnlySessionBanner } from '@/features/qr-ordering/features/cart/CartPrimitives';
import {
  CART_QUERY_KEY,
  isSessionReadOnly,
  MENU_QUERY_KEY,
  useFormatMoney,
} from '@/features/qr-ordering/features/cart/cartUtils';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { MenuItem, OrderItem, SelectedModifier } from '@/features/qr-ordering/types/api';

export interface ReorderSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ReorderCandidate {
  orderItem: OrderItem;
  currentItem: MenuItem | null;
  available: boolean;
  currentUnitPrice: number | null;
  priceChanged: boolean;
  resolvedModifiers?: SelectedModifier[];
}

function resolveCandidate(orderItem: OrderItem, menuById: Map<string, MenuItem>): ReorderCandidate {
  const currentItem = menuById.get(orderItem.menuItemId) ?? null;

  if (!currentItem || !currentItem.available || currentItem.soldOut) {
    return {
      orderItem,
      currentItem,
      available: false,
      currentUnitPrice: currentItem ? currentItem.price : null,
      priceChanged: false,
      resolvedModifiers: orderItem.selectedModifiers,
    };
  }

  let modifiersDelta = 0;
  let modifiersAvailable = true;
  let resolvedModifiers = orderItem.selectedModifiers;

  if (orderItem.selectedModifiers && orderItem.selectedModifiers.length > 0) {
    resolvedModifiers = orderItem.selectedModifiers.map((mod) => {
      const group = currentItem.modifierGroups?.find((g) => g.id === mod.groupId);
      const option = group?.options.find((o) => o.id === mod.optionId);
      if (currentItem.modifierGroups && (!group || !option || !option.available)) {
        modifiersAvailable = false;
      }
      const delta = option ? option.priceDelta : mod.priceDelta;
      modifiersDelta += delta;
      return option
        ? {
            groupId: mod.groupId,
            groupName: group?.name ?? mod.groupName,
            optionId: option.id,
            optionName: option.name,
            priceDelta: option.priceDelta,
          }
        : mod;
    });
  }

  if (!modifiersAvailable) {
    return {
      orderItem,
      currentItem,
      available: false,
      currentUnitPrice: currentItem.price + modifiersDelta,
      priceChanged: false,
      resolvedModifiers,
    };
  }

  const currentUnitPrice = currentItem.price + modifiersDelta;
  const priceChanged = Math.abs(currentUnitPrice - orderItem.unitPrice) > 0.001;

  return {
    orderItem,
    currentItem,
    available: true,
    currentUnitPrice,
    priceChanged,
    resolvedModifiers,
  };
}

export function ReorderSheet({ open, onOpenChange }: ReorderSheetProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const formatMoney = useFormatMoney();

  const reorderBatch = useUiStore((s) => s.reorderBatch);
  const addToast = useUiStore((s) => s.addToast);
  const sessionStatus = useSessionStore((s) => s.sessionStatus);

  const readOnly = isSessionReadOnly(sessionStatus);

  const menuQuery = useQuery({
    queryKey: MENU_QUERY_KEY,
    queryFn: ({ signal }) => getSessionMenu(signal),
    enabled: open && Boolean(reorderBatch),
  });

  const menuById = useMemo(() => {
    const map = new Map<string, MenuItem>();
    for (const category of menuQuery.data?.categories ?? []) {
      for (const item of category.items) {
        map.set(item.id, item);
      }
    }
    return map;
  }, [menuQuery.data]);

  const candidates = useMemo(() => {
    if (!reorderBatch || !menuQuery.data) return [];
    return reorderBatch.items.map((item) => resolveCandidate(item, menuById));
  }, [reorderBatch, menuQuery.data, menuById]);

  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync defaults whenever the opened batch or fresh menu data updates
  useEffect(() => {
    if (!open || !reorderBatch) return;

    const nextSelected: Record<string, boolean> = {};
    const nextQty: Record<string, number> = {};

    for (const item of reorderBatch.items) {
      nextQty[item.id] = Math.max(1, item.quantity);
    }

    if (candidates.length > 0) {
      for (const candidate of candidates) {
        nextSelected[candidate.orderItem.id] = candidate.available;
      }
    }

    setSelectedIds(nextSelected);
    setQuantities(nextQty);
  }, [open, reorderBatch, candidates]);

  const selectedCandidates = useMemo(
    () => candidates.filter((c) => c.available && Boolean(selectedIds[c.orderItem.id])),
    [candidates, selectedIds],
  );

  const selectedEstimatedTotal = useMemo(() => {
    return selectedCandidates.reduce((sum, c) => {
      const qty = quantities[c.orderItem.id] ?? c.orderItem.quantity;
      return sum + (c.currentUnitPrice ?? 0) * qty;
    }, 0);
  }, [selectedCandidates, quantities]);

  const handleToggle = (orderItemId: string, checked: boolean) => {
    triggerHaptic(6);
    setSelectedIds((prev) => ({ ...prev, [orderItemId]: checked }));
  };

  const handleQuantityChange = (orderItemId: string, nextQty: number) => {
    setQuantities((prev) => ({ ...prev, [orderItemId]: Math.max(1, nextQty) }));
  };

  const handleAddSelected = async () => {
    if (readOnly || isSubmitting || selectedCandidates.length === 0) return;

    setIsSubmitting(true);
    let addedCount = 0;

    try {
      for (const candidate of selectedCandidates) {
        const qty = quantities[candidate.orderItem.id] ?? candidate.orderItem.quantity;
        await addCartItem({
          menuItemId: candidate.orderItem.menuItemId,
          quantity: qty,
          notes: candidate.orderItem.notes ?? undefined,
          selectedModifiers: candidate.resolvedModifiers,
        });
        addedCount += qty;
      }

      await queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      triggerHaptic([10, 30]);

      addToast({
        title: `Added ${addedCount} ${addedCount === 1 ? 'dish' : 'dishes'} to cart`,
        description: 'Current menu prices applied.',
        variant: 'success',
      });

      onOpenChange(false);
      navigate('/qr/cart');
    } catch (error) {
      const message = isApiError(error)
        ? error.model.message
        : 'Some items could not be added. Please check your cart and try again.';
      await queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      addToast({
        title: 'Could not add all items',
        description: message,
        variant: 'danger',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const batchLabel =
    reorderBatch?.batchNumber != null ? `Batch #${reorderBatch.batchNumber}` : 'Past order';

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting && !next) return;
        onOpenChange(next);
      }}
      title="Order Again"
      description={
        reorderBatch
          ? `Select dishes from ${batchLabel} using current menu prices and availability.`
          : undefined
      }
      dismissible={!isSubmitting}
    >
      {!reorderBatch ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="No past batches yet"
          description="Items from earlier kitchen batches can be re-added here."
        />
      ) : (
        <div className="space-y-4">
          {readOnly && <ReadOnlySessionBanner status={sessionStatus} />}

          {menuQuery.isLoading ? (
            <div className="space-y-2.5" aria-label="Checking current menu availability">
              <ListRowSkeleton />
              <ListRowSkeleton />
              <ListRowSkeleton />
            </div>
          ) : menuQuery.isError ? (
            <ErrorState
              title="Could not verify live menu"
              message="We need the current menu to check prices and availability before reordering."
              onRetry={() => void menuQuery.refetch()}
              retrying={menuQuery.isFetching}
            />
          ) : candidates.length === 0 ? (
            <EmptyState
              title="No items in this batch"
              description="This batch does not contain any dishes to reorder."
            />
          ) : (
            <>
              <ul className="space-y-2.5">
                {candidates.map((candidate) => {
                  const { orderItem, currentItem, available, currentUnitPrice, priceChanged } =
                    candidate;
                  const checked = available && Boolean(selectedIds[orderItem.id]);
                  const qty = quantities[orderItem.id] ?? Math.max(1, orderItem.quantity);
                  const displayName = currentItem?.name ?? orderItem.name;
                  const dietary = currentItem?.dietary ?? orderItem.dietary;
                  const checkboxId = `reorder-item-${orderItem.id}`;

                  return (
                    <li
                      key={orderItem.id}
                      className={cn(
                        'rounded-qr-card border p-3.5 transition-colors',
                        available
                          ? checked
                            ? 'border-qr-accent/35 bg-qr-surface shadow-qr-card'
                            : 'border-qr-hairline bg-qr-surface'
                          : 'border-qr-hairline bg-qr-surface-2/65 opacity-75',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox.Root
                          id={checkboxId}
                          checked={checked}
                          disabled={!available || readOnly || isSubmitting}
                          onCheckedChange={(val) => handleToggle(orderItem.id, val === true)}
                          aria-label={`Select ${displayName}`}
                          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border border-qr-hairline-strong bg-qr-surface text-qr-accent-contrast transition-colors disabled:cursor-not-allowed disabled:opacity-45 data-[state=checked]:border-qr-accent data-[state=checked]:bg-qr-accent"
                        >
                          <Checkbox.Indicator>
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                          </Checkbox.Indicator>
                        </Checkbox.Root>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <label
                              htmlFor={checkboxId}
                              className={cn(
                                'min-w-0 flex-1',
                                available && !readOnly ? 'cursor-pointer' : 'cursor-default',
                              )}
                            >
                              <div className="flex items-center gap-1.5">
                                {dietary && <VegNonVegMark dietary={dietary} size="sm" />}
                                <span
                                  className={cn(
                                    'truncate font-qr-display text-15 font-semibold',
                                    available ? 'text-qr-ink-primary' : 'text-qr-ink-muted line-through',
                                  )}
                                >
                                  {displayName}
                                </span>
                              </div>

                              {candidate.resolvedModifiers &&
                                candidate.resolvedModifiers.length > 0 && (
                                  <p className="mt-0.5 text-12 text-qr-ink-secondary">
                                    {candidate.resolvedModifiers
                                      .map((m) => m.optionName)
                                      .join(' · ')}
                                  </p>
                                )}
                            </label>

                            {!available ? (
                              <span className="shrink-0 rounded-full bg-qr-semantic-danger-soft px-2.5 py-0.5 text-12 font-semibold text-qr-semantic-danger">
                                Unavailable
                              </span>
                            ) : (
                              currentUnitPrice != null && (
                                <div className="shrink-0 text-right">
                                  <span className="tabular-nums text-15 font-semibold text-qr-ink-primary">
                                    {formatMoney(currentUnitPrice * qty)}
                                  </span>
                                </div>
                              )
                            )}
                          </div>

                          {/* Current vs historical price pill */}
                          {available && priceChanged && currentUnitPrice != null && (
                            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-qr-semantic-warning-soft px-2.5 py-0.5 text-12 font-medium text-qr-ink-primary">
                              <span className="text-qr-ink-secondary">Price updated:</span>
                              <span className="tabular-nums text-qr-ink-muted line-through">
                                {formatMoney(orderItem.unitPrice)}
                              </span>
                              <span aria-hidden="true">&rarr;</span>
                              <span className="tabular-nums font-semibold">
                                {formatMoney(currentUnitPrice)}
                              </span>
                            </div>
                          )}

                          {/* Quantity stepper for selectable items */}
                          {available && (
                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <span className="tabular-nums text-12 text-qr-ink-secondary">
                                {currentUnitPrice != null
                                  ? `${formatMoney(currentUnitPrice)} each`
                                  : ''}
                              </span>
                              <Stepper
                                size="sm"
                                min={1}
                                max={99}
                                value={qty}
                                disabled={!checked || readOnly || isSubmitting}
                                ariaLabelPrefix={displayName}
                                onChange={(next) => handleQuantityChange(orderItem.id, next)}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="sticky bottom-0 border-t border-qr-hairline bg-qr-surface pt-3">
                <Button
                  size="lg"
                  fullWidth
                  loading={isSubmitting}
                  disabled={readOnly || selectedCandidates.length === 0 || isSubmitting}
                  onClick={() => void handleAddSelected()}
                >
                  {selectedCandidates.length > 0
                    ? `Add selected to cart · ${formatMoney(selectedEstimatedTotal)}`
                    : 'Add selected to cart'}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}
