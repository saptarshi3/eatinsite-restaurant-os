import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  addCartItem,
  deleteCartItem,
  getCart,
  getSessionMenu,
  updateCartItem,
} from '@/features/qr-ordering/api/endpoints';
import { isApiError } from '@/features/qr-ordering/api/client';
import { isMockModeEnabled } from '@/features/qr-ordering/lib/env';
import { useFlyToCart } from '@/features/qr-ordering/hooks/useFlyToCart';
import { applyOptimisticCartQuantity, useCartStore } from '@/features/qr-ordering/store/cartStore';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { CartResponse, MenuItem, MenuResponse } from '@/features/qr-ordering/types/api';
import {
  buildOptimisticAddedCart,
  findTargetCartItem,
  getCartQuantityForItem,
  hasRequiredModifiers,
  isItemSoldOut,
} from './menuHelpers';

export function useMenuQuery() {
  const sessionId = useSessionStore(s => s.sessionId);
  const token = useSessionStore(s => s.token);
  const wsStatus = useUiStore((s) => s.wsStatus);
  const prevAvailabilityRef = useRef<Map<string, { soldOut: boolean; name: string }> | null>(null);

  const query = useQuery<MenuResponse>({
    queryKey: ['menu', sessionId],
    queryFn: ({ signal }) => getSessionMenu(signal),
    enabled: isMockModeEnabled() || Boolean(token && sessionId),
    refetchOnWindowFocus: true,
    refetchInterval: wsStatus === 'polling' ? 8000 : false,
  });

  useEffect(() => {
    if (!query.data) return;

    const nextMap = new Map<string, { soldOut: boolean; name: string }>();
    for (const category of query.data.categories) {
      for (const item of category.items) {
        nextMap.set(item.id, {
          soldOut: isItemSoldOut(item),
          name: item.name,
        });
      }
    }

    const prevMap = prevAvailabilityRef.current;
    if (prevMap !== null) {
      const becameSoldOut: string[] = [];
      const becameAvailable: string[] = [];

      for (const [id, current] of nextMap.entries()) {
        const prev = prevMap.get(id);
        if (!prev) continue;
        if (!prev.soldOut && current.soldOut) {
          becameSoldOut.push(current.name);
        } else if (prev.soldOut && !current.soldOut) {
          becameAvailable.push(current.name);
        }
      }

      const addToast = useUiStore.getState().addToast;

      if (becameSoldOut.length === 1 && becameSoldOut[0]) {
        addToast({
          title: `${becameSoldOut[0]} just sold out`,
          variant: 'warning',
        });
      } else if (becameSoldOut.length > 1) {
        addToast({
          title: `${becameSoldOut.length} dishes just sold out`,
          description: becameSoldOut.slice(0, 2).join(', '),
          variant: 'warning',
        });
      }

      if (becameAvailable.length === 1 && becameAvailable[0]) {
        addToast({
          title: `${becameAvailable[0]} is available again`,
          variant: 'success',
        });
      } else if (becameAvailable.length > 1) {
        addToast({
          title: `${becameAvailable.length} dishes are available again`,
          description: becameAvailable.slice(0, 2).join(', '),
          variant: 'success',
        });
      }
    }

    prevAvailabilityRef.current = nextMap;
  }, [query.data]);

  return query;
}

export function useCartQuery() {
  const token = useSessionStore((s) => s.token);
  const sessionId = useSessionStore((s) => s.sessionId);
  const wsStatus = useUiStore((s) => s.wsStatus);
  const localCart = useCartStore((s) => s.localCart);
  const hasSession = Boolean(token && sessionId);

  const serverQuery = useQuery<CartResponse>({
    queryKey: ['cart'],
    queryFn: ({ signal }) => getCart(signal),
    enabled: hasSession,
    refetchInterval: wsStatus === 'polling' ? 8000 : false,
  });


  if (!hasSession) {
    return {
      ...serverQuery,
      data: localCart,
      isLoading: false,
      isError: false,
    };
  }

  return serverQuery;
}

function getErrorToastMessage(error: unknown, fallback: string): string {
  if (isApiError(error)) {
    return error.model.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function useQuickCartActions(cart: CartResponse | undefined) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { flyFromElement } = useFlyToCart();
  const [pendingItemIds, setPendingItemIds] = useState<Set<string>>(() => new Set());

  const markPending = useCallback((menuItemId: string, pending: boolean) => {
    setPendingItemIds((prev) => {
      const next = new Set(prev);
      if (pending) {
        next.add(menuItemId);
      } else {
        next.delete(menuItemId);
      }
      return next;
    });
  }, []);

  const addMutation = useMutation({
    mutationFn: async ({ item }: { item: MenuItem }) => {
      return addCartItem({
        menuItemId: item.id,
        quantity: 1,
      });
    },
    onMutate: async ({ item }) => {
      markPending(item.id, true);
      await queryClient.cancelQueries({ queryKey: ['cart'] });
      const previousCart = queryClient.getQueryData<CartResponse>(['cart']);
      queryClient.setQueryData<CartResponse>(['cart'], (old) =>
        buildOptimisticAddedCart(old, item, 1),
      );
      return { previousCart, menuItemId: item.id };
    },
    onSuccess: (serverCart) => {
      queryClient.setQueryData(['cart'], serverCart);
    },
    onError: (error, _vars, context) => {
      if (context?.previousCart !== undefined) {
        queryClient.setQueryData(['cart'], context.previousCart);
      } else {
        void queryClient.invalidateQueries({ queryKey: ['cart'] });
      }
      useUiStore.getState().addToast({
        title: 'Could not add dish',
        description: getErrorToastMessage(error, 'Please try again.'),
        variant: 'danger',
      });
    },
    onSettled: (_data, _error, vars) => {
      markPending(vars.item.id, false);
    },
  });

  const quantityMutation = useMutation({
    mutationFn: async ({
      cartItemId,
      nextLineQty,
    }: {
      menuItemId: string;
      cartItemId: string;
      nextLineQty: number;
    }) => {
      if (nextLineQty <= 0) {
        return deleteCartItem(cartItemId);
      }
      return updateCartItem(cartItemId, { quantity: nextLineQty });
    },
    onMutate: async ({ menuItemId, cartItemId, nextLineQty }) => {
      markPending(menuItemId, true);
      await queryClient.cancelQueries({ queryKey: ['cart'] });
      const previousCart = queryClient.getQueryData<CartResponse>(['cart']);
      queryClient.setQueryData<CartResponse | undefined>(['cart'], (old) =>
        applyOptimisticCartQuantity(old, cartItemId, nextLineQty),
      );
      return { previousCart };
    },
    onSuccess: (serverCart) => {
      queryClient.setQueryData(['cart'], serverCart);
    },
    onError: (error, _vars, context) => {
      if (context?.previousCart !== undefined) {
        queryClient.setQueryData(['cart'], context.previousCart);
      } else {
        void queryClient.invalidateQueries({ queryKey: ['cart'] });
      }
      useUiStore.getState().addToast({
        title: 'Could not update quantity',
        description: getErrorToastMessage(error, 'Please try again.'),
        variant: 'danger',
      });
    },
    onSettled: (_data, _error, vars) => {
      markPending(vars.menuItemId, false);
    },
  });

  const handleInitialAdd = useCallback(
    (item: MenuItem, event?: MouseEvent<HTMLElement>) => {
      if (isItemSoldOut(item)) return;
      if (hasRequiredModifiers(item)) {
        navigate(`/qr/item/${item.id}`);
        return;
      }
      if (pendingItemIds.has(item.id)) return;
      flyFromElement(event, item.name);

      const { token, sessionId } = useSessionStore.getState();
      if ((!token || !sessionId) && !isMockModeEnabled()) return;
      if (!token || !sessionId) {
        useCartStore.getState().addLocalCartItem({ menuItem: item, quantity: 1 });
        return;
      }

      addMutation.mutate({ item });
    },
    [addMutation, flyFromElement, navigate, pendingItemIds],
  );

  const handleQuantityChange = useCallback(
    (item: MenuItem, nextTotalQty: number) => {
      if (pendingItemIds.has(item.id)) return;
      const currentTotalQty = getCartQuantityForItem(cart, item.id);
      const delta = nextTotalQty - currentTotalQty;
      if (delta === 0) return;

      const targetLine = findTargetCartItem(cart, item.id);
      if (!targetLine) {
        if (delta > 0) {
          handleInitialAdd(item);
        }
        return;
      }

      if (targetLine.id.startsWith('optimistic-')) return;

      const nextLineQty = Math.max(0, targetLine.quantity + delta);
      const { token, sessionId } = useSessionStore.getState();
      if ((!token || !sessionId) && !isMockModeEnabled()) return;
      if (!token || !sessionId) {
        useCartStore.getState().updateLocalCartItem(targetLine.id, { quantity: nextLineQty });
        return;
      }

      quantityMutation.mutate({
        menuItemId: item.id,
        cartItemId: targetLine.id,
        nextLineQty,
      });
    },
    [cart, handleInitialAdd, pendingItemIds, quantityMutation],
  );

  return {
    pendingItemIds,
    handleInitialAdd,
    handleQuantityChange,
  };
}
