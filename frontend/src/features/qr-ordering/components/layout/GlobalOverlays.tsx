import { AnimatePresence, motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertOctagon,
  BellRing,
  Clock,
  FastForward,
  Monitor,
  Moon,
  PackageX,
  QrCode,
  RotateCcw,
  Share2,
  Sun,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { Sheet } from '@/features/qr-ordering/components/ui/Sheet';
import { ToastViewport } from '@/features/qr-ordering/components/ui/Toast';
import { ReorderSheet } from '@/features/qr-ordering/features/cart/ReorderSheet';
import { CallWaiterSheet } from '@/features/qr-ordering/features/service/CallWaiterSheet';
import { JoinCodeSheet } from '@/features/qr-ordering/features/session/JoinCodeSheet';
import { TableConnectSheet } from '@/features/qr-ordering/features/session/TableConnectSheet';
import { cn } from '@/features/qr-ordering/lib/cn';
import { isMockModeEnabled } from '@/features/qr-ordering/lib/env';
import { GENTLE_SPRING } from '@/features/qr-ordering/lib/motion';
import { useCartStore } from '@/features/qr-ordering/store/cartStore';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { ThemeMode } from '@/features/qr-ordering/types/api';

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

function FlyingCartOrb() {
  const flyingItem = useUiStore((s) => s.flyingItem);
  const targetRect = useUiStore((s) => s.cartBadgeTargetRect);
  const clearFlyingItem = useUiStore((s) => s.clearFlyingItem);

  return (
    <AnimatePresence>
      {flyingItem && targetRect && (
        <motion.div
          key={flyingItem.id}
          initial={{
            x: flyingItem.startX - 10,
            y: flyingItem.startY - 10,
            scale: 1,
            opacity: 1,
          }}
          animate={{
            x: targetRect.x + targetRect.width / 2 - 10,
            y: targetRect.y + targetRect.height / 2 - 10,
            scale: 0.45,
            opacity: 0.25,
          }}
          exit={{ opacity: 0 }}
          transition={GENTLE_SPRING}
          onAnimationComplete={() => clearFlyingItem(flyingItem.id)}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-[70] flex h-5 w-5 items-center justify-center rounded-full bg-qr-accent shadow-qr-card"
        >
          <span className="h-2 w-2 rounded-full bg-qr-accent-contrast" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SessionExpiredModal() {
  const open = useSessionStore((s) => s.expiredModalOpen);
  const closeExpiredModal = useSessionStore((s) => s.closeExpiredModal);
  const clearSession = useSessionStore((s) => s.clearSession);
  const navigate = useNavigate();

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) closeExpiredModal();
      }}
      dismissible={false}
      showCloseButton={false}
      title="Table session ended"
      description="Your dining session has expired or been closed by the restaurant."
    >
      <div className="space-y-5 pt-2">
        <div className="flex items-start gap-3.5 rounded-qr-card border border-qr-hairline bg-qr-surface-2 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-qr-semantic-warning-soft text-qr-semantic-warning">
            <Clock className="h-5 w-5" />
          </div>
          <div className="text-13 leading-relaxed text-qr-ink-secondary">
            To start a new order or view a fresh menu, please scan the QR code on your table again.
          </div>
        </div>

        <Button
          fullWidth
          leftIcon={<QrCode className="h-4 w-4" />}
          onClick={() => {
            clearSession();
            closeExpiredModal();
            navigate('/qr', { replace: true });
          }}
        >
          Scan Table QR Again
        </Button>
      </div>
    </Sheet>
  );
}

function IsolationViolationModal() {
  const open = useSessionStore((s) => s.isolationErrorOpen);
  const closeIsolationError = useSessionStore((s) => s.closeIsolationError);
  const tableLabel = useSessionStore((s) => s.tableLabel);
  const navigate = useNavigate();

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) closeIsolationError();
      }}
      title="Wrong table access"
      description="This action does not belong to your active table session."
    >
      <div className="space-y-5 pt-2">
        <div className="flex items-start gap-3.5 rounded-qr-card border border-qr-semantic-danger/25 bg-qr-semantic-danger-soft/50 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-qr-semantic-danger-soft text-qr-semantic-danger">
            <AlertOctagon className="h-5 w-5" />
          </div>
          <div className="text-13 leading-relaxed text-qr-ink-primary">
            {tableLabel
              ? `You are currently connected to ${tableLabel}. To switch tables, scan the new table's QR code.`
              : 'Please return to your active table or scan the QR code at your table.'}
          </div>
        </div>

        <div className="flex gap-2.5">
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              closeIsolationError();
              navigate('/qr', { replace: true });
            }}
          >
            Back to Table
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

function SettingsSheet() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const activeSheet = useUiStore((s) => s.activeSheet);
  const openSheet = useUiStore((s) => s.openSheet);
  const closeSheet = useUiStore((s) => s.closeSheet);
  const addToast = useUiStore((s) => s.addToast);

  const themeMode = useSessionStore((s) => s.themeMode);
  const setThemeMode = useSessionStore((s) => s.setThemeMode);
  const branding = useSessionStore((s) => s.branding);
  const tableLabel = useSessionStore((s) => s.tableLabel);
  const sessionId = useSessionStore((s) => s.sessionId);
  const clearSession = useSessionStore((s) => s.clearSession);
  const mockMode = isMockModeEnabled();

  return (
    <Sheet
      open={activeSheet === 'settings'}
      onOpenChange={(open) => {
        if (!open) closeSheet();
      }}
      title="Table & Preferences"
      description={tableLabel ? `${branding.name} · ${tableLabel}` : `${branding.name} preferences`}
    >
      <div className="space-y-5 pt-1">
        {/* Theme Selector */}
        <div>
          <p className="mb-2.5 text-12 font-semibold uppercase tracking-[0.08em] text-qr-ink-muted">
            Appearance
          </p>
          <div className="grid grid-cols-3 gap-2 rounded-qr-control border border-qr-hairline bg-qr-surface-2 p-1">
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = themeMode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setThemeMode(option.value)}
                  className={cn(
                    'flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] text-13 font-medium transition-all',
                    active
                      ? 'bg-qr-surface text-qr-ink-primary shadow-qr-card'
                      : 'text-qr-ink-secondary hover:text-qr-ink-primary',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Table Actions */}
        <div className="space-y-2.5">
          <p className="text-12 font-semibold uppercase tracking-[0.08em] text-qr-ink-muted">
            Table Actions
          </p>

          <button
            type="button"
            onClick={() => openSheet('join-code')}
            className="flex min-h-[52px] w-full items-center justify-between rounded-qr-card border border-qr-hairline bg-qr-surface px-4 py-3 text-left transition-colors hover:bg-qr-surface-2"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-qr-accent-soft text-qr-accent-ink">
                <Share2 className="h-4 w-4" />
              </div>
              <div>
                <p className="text-15 font-medium text-qr-ink-primary">Share Table Code</p>
                <p className="text-12 text-qr-ink-secondary">
                  Let guests at your table order together
                </p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => openSheet('call-waiter')}
            className="flex min-h-[52px] w-full items-center justify-between rounded-qr-card border border-qr-hairline bg-qr-surface px-4 py-3 text-left transition-colors hover:bg-qr-surface-2"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-qr-gold-soft text-qr-gold-ink">
                <BellRing className="h-4 w-4" />
              </div>
              <div>
                <p className="text-15 font-medium text-qr-ink-primary">Request Assistance</p>
                <p className="text-12 text-qr-ink-secondary">Water, cutlery, or server assistance</p>
              </div>
            </div>
          </button>
        </div>

        {import.meta.env.DEV && mockMode && sessionId && (
          <div className="space-y-2.5 border-t border-qr-hairline pt-4">
            <p className="text-12 font-semibold uppercase tracking-[0.08em] text-qr-ink-muted">
              Local Demo Controls
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Users className="h-3.5 w-3.5" />}
                onClick={() => {
                  void import('@/features/qr-ordering/api/mockServer').then(({ simulateCoDinerCartAdd }) => {
                    const res = simulateCoDinerCartAdd();
                    if (res) {
                      addToast({
                        title: `Meera added ${res.addedName}`,
                        description: 'Synced to your shared table cart.',
                        variant: 'default',
                      });
                    } else {
                      addToast({
                        title: 'Cart is currently locked',
                        description: 'Ordering is paused after requesting the bill.',
                        variant: 'warning',
                      });
                    }
                  });
                }}
              >
                Co-diner add
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<PackageX className="h-3.5 w-3.5" />}
                onClick={() => {
                  void import('@/features/qr-ordering/api/mockServer').then(({ simulateToggleDishAvailability }) => {
                    const res = simulateToggleDishAvailability();
                    if (res) {
                      addToast({
                        title: res.soldOut
                          ? `${res.itemName} marked sold out`
                          : `${res.itemName} restocked`,
                        variant: res.soldOut ? 'warning' : 'success',
                      });
                    }
                  });
                }}
              >
                Toggle sold out
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<FastForward className="h-3.5 w-3.5" />}
                onClick={() => {
                  void import('@/features/qr-ordering/api/mockServer').then(({ simulateAdvanceLiveStatuses }) => {
                    const summary = simulateAdvanceLiveStatuses();
                    addToast({ title: summary, variant: 'default' });
                  });
                }}
              >
                Advance status
              </Button>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => {
                  void import('@/features/qr-ordering/api/mockServer').then(({ resetMockDb }) => {
                    resetMockDb();
                    clearSession();
                    useCartStore.getState().clearExternalUpdate();
                    useCartStore.getState().rotateIdempotencyKey();
                    queryClient.clear();
                    closeSheet();
                    navigate('/qr/t/table-12', { replace: true });
                  });
                }}
              >
                Reset demo
              </Button>
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}

export function GlobalOverlays({ readOnly = false }: { readOnly?: boolean }) {
  const activeSheet = useUiStore((s) => s.activeSheet);
  const openSheet = useUiStore((s) => s.openSheet);
  const closeSheet = useUiStore((s) => s.closeSheet);

  return (
    <>
      <ToastViewport />
      <FlyingCartOrb />
      <SessionExpiredModal />
      <IsolationViolationModal />
      <SettingsSheet />
      {!readOnly && <CallWaiterSheet
        open={activeSheet === 'call-waiter'}
        onOpenChange={(open) => (open ? openSheet('call-waiter') : closeSheet())}
      />}
      <JoinCodeSheet
        open={activeSheet === 'join-code'}
        onOpenChange={(open) => (open ? openSheet('join-code') : closeSheet())}
      />
      {!readOnly && <ReorderSheet
        open={activeSheet === 'reorder'}
        onOpenChange={(open) => (open ? openSheet('reorder') : closeSheet())}
      />}
      <TableConnectSheet
        open={activeSheet === 'table-connect'}
        onOpenChange={(open) => (open ? openSheet('table-connect') : closeSheet())}
      />
    </>
  );
}
