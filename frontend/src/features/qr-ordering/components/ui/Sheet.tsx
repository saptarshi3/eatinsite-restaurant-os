import { type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/features/qr-ordering/lib/cn';
import { sheetBackdropVariants, sheetPanelVariants } from '@/features/qr-ordering/lib/motion';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  children: ReactNode;
  showCloseButton?: boolean;
  dismissible?: boolean;
  className?: string;
  contentClassName?: string;
}

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  showCloseButton = true,
  dismissible = true,
  className,
  contentClassName,
}: SheetProps) {
  const dragControls = useDragControls();
  const prefersReducedMotion = useReducedMotion();
  const portalContainer =
    typeof document === 'undefined'
      ? undefined
      : (document.querySelector<HTMLElement>('.qr-app') ?? undefined);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!dismissible) return;
    if (info.offset.y > 100 || info.velocity.y > 480) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!dismissible && !next) return;
        onOpenChange(next);
      }}
    >
      <AnimatePresence>
        {open && (
          <Dialog.Portal container={portalContainer} forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                variants={sheetBackdropVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="fixed inset-0 z-50 bg-[var(--bg-backdrop)] backdrop-blur-[2px]"
              />
            </Dialog.Overlay>

            <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center">
              <Dialog.Content
                asChild
                forceMount
                onInteractOutside={(e) => {
                  if (!dismissible) e.preventDefault();
                }}
                onEscapeKeyDown={(e) => {
                  if (!dismissible) e.preventDefault();
                }}
              >
                <motion.div
                  variants={prefersReducedMotion ? undefined : sheetPanelVariants}
                  initial={prefersReducedMotion ? { opacity: 0 } : 'initial'}
                  animate={prefersReducedMotion ? { opacity: 1 } : 'animate'}
                  exit={prefersReducedMotion ? { opacity: 0 } : 'exit'}
                  drag={dismissible ? 'y' : false}
                  dragControls={dragControls}
                  dragListener={false}
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0.06, bottom: 0.5 }}
                  onDragEnd={handleDragEnd}
                  className={cn(
                    'pointer-events-auto relative flex max-h-[90dvh] w-full max-w-[430px] flex-col',
                    'rounded-t-qr-sheet border-t border-qr-hairline bg-qr-surface shadow-qr-sheet',
                    'pb-safe focus:outline-none',
                    className,
                  )}
                >
                  {/* Drag Handle */}
                  <div
                    onPointerDown={(e) => {
                      if (dismissible) dragControls.start(e);
                    }}
                    className="flex w-full cursor-grab touch-none items-center justify-center pb-2 pt-3 active:cursor-grabbing"
                    aria-hidden="true"
                  >
                    <div className="h-1 w-10 rounded-full bg-qr-hairline-strong" />
                  </div>

                  {/* Header */}
                  {(title || description || showCloseButton) && (
                    <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-1">
                      <div className="min-w-0 flex-1">
                        {title && (
                          <Dialog.Title className="font-qr-display text-20 font-semibold text-qr-ink-primary">
                            {title}
                          </Dialog.Title>
                        )}
                        {description && (
                          <Dialog.Description className="mt-1 text-13 text-qr-ink-secondary">
                            {description}
                          </Dialog.Description>
                        )}
                      </div>
                      {showCloseButton && dismissible && (
                        <Dialog.Close asChild>
                          <button
                            type="button"
                            aria-label="Close"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-qr-surface-2 text-qr-ink-secondary transition-colors hover:text-qr-ink-primary"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </Dialog.Close>
                      )}
                    </div>
                  )}

                  {/* Body */}
                  <div className={cn('overflow-y-auto px-5 pb-4', contentClassName)}>
                    {children}
                  </div>
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
