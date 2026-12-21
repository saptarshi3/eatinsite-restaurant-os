import { useCallback, type MouseEvent } from 'react';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';

/**
 * Triggers a smooth fly-to-cart visual pulse from the tapped control's screen coordinates
 * toward the registered cart badge target rect.
 */
export function useFlyToCart() {
  const triggerFlyingItem = useUiStore((s) => s.triggerFlyingItem);

  const flyFromElement = useCallback(
    (source?: HTMLElement | MouseEvent<HTMLElement> | null, label?: string) => {
      triggerHaptic(8);

      let startX = window.innerWidth / 2;
      let startY = window.innerHeight * 0.65;

      if (source) {
        if ('currentTarget' in source && source.currentTarget) {
          const rect = source.currentTarget.getBoundingClientRect();
          startX = rect.left + rect.width / 2;
          startY = rect.top + rect.height / 2;
        } else if (source instanceof HTMLElement) {
          const rect = source.getBoundingClientRect();
          startX = rect.left + rect.width / 2;
          startY = rect.top + rect.height / 2;
        }
      }

      triggerFlyingItem({ startX, startY, label });
    },
    [triggerFlyingItem],
  );

  return { flyFromElement };
}
