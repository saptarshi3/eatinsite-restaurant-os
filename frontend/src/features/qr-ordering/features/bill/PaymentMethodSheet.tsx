import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  BellRing,
  Check,
  CreditCard,
  Landmark,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { isApiError } from '@/features/qr-ordering/api/client';
import { initiatePayment, getPaymentShares } from '@/features/qr-ordering/api/endpoints';
import { isMockModeEnabled } from '@/features/qr-ordering/lib/env';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { Sheet } from '@/features/qr-ordering/components/ui/Sheet';
import {
  buildSafeReturnUrl,
  getPaymentProvider,
  type PaymentLaunchResult,
} from '@/features/qr-ordering/features/bill/paymentAdapter';
import { cn } from '@/features/qr-ordering/lib/cn';
import { formatCurrency } from '@/features/qr-ordering/lib/currency';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { BillResponse, PaymentInitResponse, PaymentMethodOption } from '@/features/qr-ordering/types/api';

export interface PaymentMethodSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bill: BillResponse;
  restaurantName: string;
  tableLabel?: string | null;
  currencyLocale?: string | null;
  onCallServer: () => void;
}

export interface PaymentStatusNavigationState {
  launchResult?: PaymentLaunchResult;
  paymentInit?: PaymentInitResponse;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getMethodIcon(type: string) {
  const normalized = type.trim().toUpperCase();
  if (normalized.includes('UPI')) return Smartphone;
  if (normalized.includes('WALLET')) return Wallet;
  if (normalized.includes('NET') || normalized.includes('BANK')) return Landmark;
  return CreditCard;
}

function getOrCreateIdempotencyKey(
  scope: string,
  cacheRef: React.MutableRefObject<Record<string, string>>,
): string {
  const existingInRef = cacheRef.current[scope];
  if (existingInRef) return existingInRef;

  const fresh = generateIdempotencyKey();
  cacheRef.current[scope] = fresh;
  return fresh;
}

function clearIdempotencyKey(
  scope: string,
  cacheRef: React.MutableRefObject<Record<string, string>>,
): void {
  delete cacheRef.current[scope];

}

export function PaymentMethodSheet({
  open,
  onOpenChange,
  bill,
  restaurantName,
  tableLabel,
  currencyLocale,
  onCallServer,
}: PaymentMethodSheetProps) {
  const navigate = useNavigate();
  const addToast = useUiStore((s) => s.addToast);
  const idempotencyCacheRef = useRef<Record<string, string>>({});
  const [shareId,setShareId]=useState('');
  const shares=useQuery({queryKey:['payment-shares',bill.billId],queryFn:getPaymentShares,enabled:open&&!isMockModeEnabled(),staleTime:0,refetchOnMount:'always'});

  const enabledMethods = useMemo<PaymentMethodOption[]>(
    () => (bill.paymentMethods ?? []).filter((method) => method.enabled),
    [bill.paymentMethods],
  );

  const defaultMethodId = useMemo(() => {
    const recommended = enabledMethods.find((m) => m.recommended);
    return recommended?.id ?? enabledMethods[0]?.id ?? '';
  }, [enabledMethods]);

  const [selectedMethodId, setSelectedMethodId] = useState<string>(defaultMethodId);

  useEffect(() => {
    if (!open) return;
    if (!enabledMethods.some((m) => m.id === selectedMethodId)) {
      setSelectedMethodId(defaultMethodId);
    }
  }, [open, enabledMethods, selectedMethodId, defaultMethodId]);

  const currencyOptions = {
    currencyCode: bill.currencyCode,
    locale: currencyLocale,
  };

  const hasShares = !isMockModeEnabled() && Boolean(shares.data?.length);
  const selectedShare = useMemo(
    () => (hasShares && shareId ? shares.data?.find((s) => s.id === shareId) : undefined),
    [hasShares, shareId, shares.data],
  );
  const selectedShareRemaining = selectedShare
    ? Math.max(0, (selectedShare.amountPaise ?? 0) - (selectedShare.paidPaise ?? 0)) / 100
    : undefined;
  const isSelectedSharePaid = selectedShare ? selectedShareRemaining === 0 : false;
  const amountDue = selectedShareRemaining !== undefined ? selectedShareRemaining : bill.balanceDue;
  const isShareSelectionBlocked =
    !isMockModeEnabled() &&
    (shares.isLoading ||
      shares.isError ||
      (hasShares && (!selectedShare || isSelectedSharePaid)));
  const isPayDisabled = !selectedMethodId || isShareSelectionBlocked;

  const payMutation = useMutation({
    mutationFn: async (methodId: string) => {
      const scope = `${bill.billId ?? bill.sessionId}:${methodId}:${shareId}:${bill.balanceDue}`;
      const idempotencyKey = getOrCreateIdempotencyKey(scope, idempotencyCacheRef);
      const returnUrl = buildSafeReturnUrl();

      const init = await initiatePayment(
        {
          paymentMethodId: methodId,
          shareId:shareId||undefined,
          returnUrl,
        },
        idempotencyKey,
      );

      return { init, scope };
    },
    onSuccess: async ({ init, scope }) => {
      clearIdempotencyKey(scope, idempotencyCacheRef);
      triggerHaptic(12);

      const provider = getPaymentProvider(init.provider);
      const launchResult = await provider.launchCheckout(init, {
        restaurantName,
        tableLabel: bill.tableLabel ?? tableLabel ?? undefined,
      });

      onOpenChange(false);

      const state: PaymentStatusNavigationState = {
        launchResult,
        paymentInit: init,
      };
      navigate(`/qr/payment/status?paymentId=${encodeURIComponent(init.paymentId)}`, { state });
    },
    onError: (error) => {
      const message = isApiError(error)
        ? error.model.message
        : 'Could not start payment. Please try again.';
      addToast({
        title: 'Payment could not be started',
        description: message,
        variant: 'danger',
      });
    },
  });

  const handleConfirm = () => {
    if (isPayDisabled || payMutation.isPending) return;
    payMutation.mutate(selectedMethodId);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!payMutation.isPending) {
          onOpenChange(next);
        }
      }}
      dismissible={!payMutation.isPending}
      title={enabledMethods.length > 0 ? 'Choose payment method' : 'Settle at table'}
      description={
        enabledMethods.length > 0
          ? `Amount due: ${formatCurrency(amountDue, currencyOptions)}`
          : undefined
      }
    >
      {!isMockModeEnabled() && <div className="mb-4 space-y-2">
        {shares.isLoading && <p role="status">Loading payer shares…</p>}
        {shares.isError && <p role="alert">Payer shares could not load. <button onClick={()=>void shares.refetch()}>Retry</button></p>}
        {Boolean(shares.data?.length) && <label>Your payer share<select className="w-full rounded border p-3" value={shareId} onChange={e=>setShareId(e.target.value)}><option value="">Select payer</option>{shares.data?.map(s=><option key={s.id} value={s.id} disabled={(s.paidPaise??0)>=(s.amountPaise??0)}>{s.payerLabel} · {formatCurrency(((s.amountPaise??0)-(s.paidPaise??0))/100,currencyOptions)}</option>)}</select></label>}
      </div>}
      {enabledMethods.length === 0 ? (
        <div className="space-y-5 pt-2">
          <div className="flex items-start gap-3.5 rounded-qr-card border border-qr-hairline bg-qr-surface-2 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-qr-gold-soft text-qr-gold-ink">
              <BellRing className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="text-15 font-medium text-qr-ink-primary">
                Online checkout is unavailable for this check
              </p>
              <p className="text-13 leading-relaxed text-qr-ink-secondary">
                Please settle your check directly with your server at the table. We can notify them
                right away.
              </p>
            </div>
          </div>

          <Button
            fullWidth
            size="lg"
            variant="secondary"
            leftIcon={<BellRing className="h-4 w-4" />}
            onClick={() => {
              onOpenChange(false);
              onCallServer();
            }}
          >
            Request server assistance
          </Button>
        </div>
      ) : (
        <div className="space-y-5 pt-1">
          <div role="radiogroup" aria-label="Available payment methods" className="space-y-2.5">
            {enabledMethods.map((method) => {
              const Icon = getMethodIcon(method.type);
              const selected = method.id === selectedMethodId;

              return (
                <button
                  key={method.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={payMutation.isPending}
                  onClick={() => {
                    triggerHaptic(6);
                    setSelectedMethodId(method.id);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-qr-card border px-4 py-3.5 text-left transition-all',
                    selected
                      ? 'border-qr-accent bg-qr-accent-soft shadow-qr-card'
                      : 'border-qr-hairline bg-qr-surface hover:bg-qr-surface-2/60',
                    payMutation.isPending && 'opacity-70',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-qr-control transition-colors',
                        selected
                          ? 'bg-qr-accent text-qr-accent-contrast'
                          : 'bg-qr-surface-2 text-qr-ink-secondary',
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-15 font-semibold text-qr-ink-primary">
                          {method.label}
                        </span>
                        {method.recommended && (
                          <span className="rounded-full bg-qr-gold-soft px-2 py-0.5 text-12 font-medium text-qr-gold-ink">
                            Recommended
                          </span>
                        )}
                      </div>
                      {method.description && (
                        <p className="mt-0.5 truncate text-12 text-qr-ink-secondary">
                          {method.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                      selected
                        ? 'border-qr-accent bg-qr-accent text-qr-accent-contrast'
                        : 'border-qr-hairline-strong bg-qr-surface',
                    )}
                    aria-hidden="true"
                  >
                    {selected && <Check className="h-3 w-3" strokeWidth={2.5} />}
                  </div>
                </button>
              );
            })}
          </div>

          {payMutation.isError && (
            <div
              role="alert"
              className="rounded-qr-control border border-qr-semantic-danger/25 bg-qr-semantic-danger-soft/50 px-3.5 py-2.5 text-13 text-qr-semantic-danger"
            >
              {isApiError(payMutation.error)
                ? payMutation.error.model.message
                : 'Unable to initialize payment. Please try again.'}
            </div>
          )}

          <div className="space-y-3 pt-1">
            <Button
              fullWidth
              size="lg"
              loading={payMutation.isPending}
              disabled={isPayDisabled}
              onClick={handleConfirm}
            >
              Pay {formatCurrency(amountDue, currencyOptions)}
            </Button>

            <div className="flex items-center justify-center gap-1.5 text-12 text-qr-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Verified via encrypted gateway</span>
            </div>
          </div>
        </div>
      )}
    </Sheet>
  );
}
