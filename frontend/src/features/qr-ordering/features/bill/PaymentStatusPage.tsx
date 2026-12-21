import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Printer,
  Receipt,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { isApiError } from '@/features/qr-ordering/api/client';
import { getPaymentStatus, getSessionInfo, simulateDevelopmentPayment } from '@/features/qr-ordering/api/endpoints';
import { CollapsibleHeader } from '@/features/qr-ordering/components/layout/CollapsibleHeader';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { ReceiptSkeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { StatusBadge } from '@/features/qr-ordering/components/ui/StatusBadge';
import { isSafeHttpUrl, isSafeUpiIntentUrl } from '@/features/qr-ordering/features/bill/paymentAdapter';
import type { PaymentStatusNavigationState } from '@/features/qr-ordering/features/bill/PaymentMethodSheet';
import { formatCurrency } from '@/features/qr-ordering/lib/currency';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { GENTLE_SPRING } from '@/features/qr-ordering/lib/motion';
import { wsManager } from '@/features/qr-ordering/lib/wsManager';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import type { PaymentStatusResponse } from '@/features/qr-ordering/types/api';

const SAFE_QR_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

function formatPaidTimestamp(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function ChampagneShimmerBar({ reducedMotion }: { reducedMotion: boolean | null }) {
  return (
    <div
      className="relative h-1.5 w-full overflow-hidden rounded-full bg-qr-gold-soft"
      role="progressbar"
      aria-label="Confirming payment"
    >
      {reducedMotion ? (
        <div className="h-full w-2/3 rounded-full bg-qr-gold-500/80" />
      ) : (
        <motion.div
          className="absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-qr-gold-500 to-transparent"
          initial={{ x: '-100%' }}
          animate={{ x: '220%' }}
          transition={{
            duration: 1.75,
            ease: 'easeInOut',
            repeat: Infinity,
          }}
        />
      )}
    </div>
  );
}

function AnimatedSuccessMark({ reducedMotion }: { reducedMotion: boolean | null }) {
  const pathLength = useMotionValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      pathLength.set(1);
      return;
    }
    pathLength.set(0);
    const controls = animate(pathLength, 1, {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
      delay: 0.1,
    });
    return () => controls.stop();
  }, [pathLength, reducedMotion]);

  return (
    <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
      {/* Subtle champagne-gold shimmer halo (confetti-free) */}
      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-qr-gold-500/35 bg-gradient-to-tr from-qr-gold-soft via-qr-surface to-qr-gold-soft"
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={GENTLE_SPRING}
        />
      )}
      <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-qr-gold-500/40 bg-qr-gold-soft text-qr-accent-ink shadow-qr-card">
        <svg viewBox="0 0 36 36" className="h-8 w-8" fill="none" aria-hidden="true">
          <motion.path
            d="M8.5 18.5L15 25L27.5 11.5"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ pathLength }}
          />
        </svg>
      </div>
    </div>
  );
}

export function PaymentStatusPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();
  const [searchParams] = useSearchParams();

  const paymentId = searchParams.get('paymentId')?.trim() || undefined;
  const navState = (location.state as PaymentStatusNavigationState | null) ?? null;

  const token = useSessionStore((s) => s.token);
  const branding = useSessionStore((s) => s.branding);
  const tableLabel = useSessionStore((s) => s.tableLabel);
  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  const applyEntryData = useSessionStore((s) => s.applyEntryData);

  const [copiedPayload, setCopiedPayload] = useState(false);
  const [simulationBusy,setSimulationBusy]=useState(false);
  const [simulationError,setSimulationError]=useState('');
  const simulate=async(captured:boolean)=>{
    if(!paymentId||simulationBusy)return;setSimulationBusy(true);setSimulationError('');
    try{await simulateDevelopmentPayment(paymentId,captured);await statusQuery.refetch();}
    catch(e){setSimulationError(isApiError(e)?e.model.message:'Development provider could not complete this request.');}
    finally{setSimulationBusy(false);}
  };
  const succeededHandledRef = useRef<string | null>(null);

  const sessionQuery = useQuery({
    queryKey: ['session'],
    queryFn: ({ signal }) => getSessionInfo(signal),
    enabled: Boolean(token),
  });

  useEffect(() => {
    if (sessionQuery.data) {
      applyEntryData(sessionQuery.data);
    }
  }, [sessionQuery.data, applyEntryData]);

  const statusQuery = useQuery<PaymentStatusResponse | null>({
    queryKey: ['payment-status', paymentId ?? 'latest'],
    queryFn: async ({ signal }) => {
      try {
        return await getPaymentStatus(paymentId, signal);
      } catch (err) {
        if (isApiError(err) && err.model.status === 404) {
          return null;
        }
        throw err;
      }
    },
    enabled: Boolean(token),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return false;
      return data.status === 'PENDING' || data.status === 'PROCESSING' ? 2500 : false;
    },
  });

  // Listen to real-time WebSocket payment & session updates
  useEffect(() => {
    const unsubscribe = wsManager.subscribe((event) => {
      if (event.type === 'PAYMENT_UPDATED') {
        void queryClient.invalidateQueries({ queryKey: ['payment-status'] });
        void queryClient.invalidateQueries({ queryKey: ['bill'] });
        void queryClient.invalidateQueries({ queryKey: ['session'] });
      } else if (event.type === 'SESSION_UPDATED') {
        void queryClient.invalidateQueries({ queryKey: ['session'] });
      }
    });
    return unsubscribe;
  }, [queryClient]);

  const payment = statusQuery.data ?? null;

  // Sync bill and session once payment reaches SUCCEEDED
  useEffect(() => {
    if (payment?.status === 'SUCCEEDED' && succeededHandledRef.current !== payment.paymentId) {
      succeededHandledRef.current = payment.paymentId;
      triggerHaptic([10, 35, 14]);
      void queryClient.invalidateQueries({ queryKey: ['bill'] });
      void queryClient.invalidateQueries({ queryKey: ['payment-shares'] });
      void queryClient.invalidateQueries({ queryKey: ['session'] });
    }
  }, [payment?.status, payment?.paymentId, queryClient]);

  const currencyOptions = {
    currencyCode: payment?.currencyCode ?? branding.currencyCode,
    locale: branding.currencyLocale,
  };

  const qrPayload = navState?.launchResult?.qrPayload ?? navState?.paymentInit?.qrPayload ?? null;
  const upiIntentUrl =
    navState?.launchResult?.upiIntentUrl ?? navState?.paymentInit?.upiIntentUrl ?? null;

  const handleCopyPayload = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      triggerHaptic(6);
      setCopiedPayload(true);
      window.setTimeout(() => setCopiedPayload(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const isPendingState = payment?.status === 'PENDING' || payment?.status === 'PROCESSING';
  const paidTimestamp = formatPaidTimestamp(payment?.paidAt);

  return (
    <div className="pb-10">
      <CollapsibleHeader
        title="Payment Status"
        eyebrow={tableLabel ?? branding.name}
        showBack
        onBack={() => navigate('/qr/bill')}
        rightSlot={sessionStatus ? <StatusBadge status={sessionStatus} /> : undefined}
      />

      <div className="space-y-4 px-5 pt-2">
        {import.meta.env.DEV && navState?.paymentInit?.provider==='dev' && isPendingState && <section className="rounded-qr-card border bg-qr-surface p-4">
          <p className="font-semibold">Development checkout · no money moves</p>
          <p className="my-2 text-sm">Uses the existing development provider and signed server verification.</p>
          <Button disabled={simulationBusy} onClick={()=>void simulate(true)}>Simulate provider capture</Button>
          <Button variant="secondary" disabled={simulationBusy} onClick={()=>void simulate(false)}>Simulate provider failure</Button>
          {simulationError&&<p role="alert">{simulationError}</p>}
        </section>}
        {!token && (
          <EmptyState
            icon={<Receipt className="h-5 w-5" />}
            title="No active table session"
            description="Scan the QR code at your table to view your payment status."
          />
        )}

        {token && statusQuery.isLoading && <ReceiptSkeleton />}

        {token && !statusQuery.isLoading && statusQuery.isError && (
          <ErrorState
            title="Unable to check payment status"
            message={
              isApiError(statusQuery.error)
                ? statusQuery.error.model.message
                : 'We could not verify your payment status right now.'
            }
            onRetry={() => void statusQuery.refetch()}
            retrying={statusQuery.isFetching}
          />
        )}

        {token && !statusQuery.isLoading && !statusQuery.isError && !payment && (
          <EmptyState
            icon={<Receipt className="h-5 w-5" />}
            title="No active payment found"
            description="Return to your check to review your itemized bill and select a payment method."
            actionLabel="Back to Bill"
            onAction={() => navigate('/qr/bill')}
          />
        )}

        {/* 1. Processing / Pending State (Spinner-free luxury champagne-gold verification) */}
        {token && !statusQuery.isLoading && !statusQuery.isError && payment && isPendingState && (
          <div className="space-y-4">
            <section className="overflow-hidden rounded-qr-card border border-qr-gold-500/25 bg-qr-surface p-6 shadow-qr-card">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-qr-gold-500/30 bg-qr-gold-soft px-2.5 py-1 text-12 font-medium text-qr-gold-ink">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Awaiting confirmation</span>
                  </span>
                  <span className="font-qr-display text-20 font-bold tabular-nums text-qr-ink-primary">
                    {formatCurrency(payment.amount, currencyOptions)}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-qr-display text-24 font-bold text-qr-ink-primary">
                    Confirming payment...
                  </h2>
                  <p className="text-13 leading-relaxed text-qr-ink-secondary">
                    We are waiting for verified confirmation from the payment provider. This screen
                    updates automatically.
                  </p>
                </div>

                <ChampagneShimmerBar reducedMotion={prefersReducedMotion} />

                <p className="text-12 tabular-nums text-qr-ink-muted">
                  Payment ID: {payment.paymentId}
                </p>
              </div>
            </section>

            {/* Optional UPI / QR Fallback if returned from adapter launch */}
            {(isSafeUpiIntentUrl(upiIntentUrl) || qrPayload) && (
              <section className="space-y-3 rounded-qr-card border border-qr-hairline bg-qr-surface p-5 shadow-qr-card">
                <div className="space-y-1">
                  <h3 className="font-qr-display text-17 font-semibold text-qr-ink-primary">
                    Complete in your UPI app
                  </h3>
                  <p className="text-13 text-qr-ink-secondary">
                    If your payment app did not open automatically, launch it below or use the
                    payment code.
                  </p>
                </div>

                {qrPayload && SAFE_QR_DATA_IMAGE_RE.test(qrPayload) && (
                  <div className="flex justify-center rounded-qr-card border border-qr-hairline bg-white p-4">
                    <img
                      src={qrPayload}
                      alt="UPI payment QR code"
                      className="h-44 w-44 object-contain"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  {isSafeUpiIntentUrl(upiIntentUrl) && (
                    <a
                      href={upiIntentUrl}
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-qr-control bg-qr-accent px-5 text-15 font-medium text-qr-accent-contrast shadow-qr-card transition-colors hover:brightness-[1.04]"
                    >
                      <Smartphone className="h-4 w-4" />
                      <span>Open UPI App</span>
                    </a>
                  )}

                  {qrPayload && !SAFE_QR_DATA_IMAGE_RE.test(qrPayload) && (
                    <button
                      type="button"
                      onClick={() => void handleCopyPayload(qrPayload)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-qr-control border border-qr-hairline bg-qr-surface-2 px-3.5 py-2 text-left text-12 text-qr-ink-secondary transition-colors hover:text-qr-ink-primary"
                    >
                      <span className="truncate font-mono">{qrPayload}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-qr-sans font-medium text-qr-accent-ink">
                        {copiedPayload ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </>
                        )}
                      </span>
                    </button>
                  )}
                </div>
              </section>
            )}

            <Button
              fullWidth
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate('/qr/bill')}
            >
              Return to bill
            </Button>
          </div>
        )}

        {/* 2. Success State (SUCCEEDED) */}
        {token &&
          !statusQuery.isLoading &&
          !statusQuery.isError &&
          payment?.status === 'SUCCEEDED' && (
            <div className="space-y-4">
              <section className="relative overflow-hidden rounded-qr-card border border-qr-gold-500/30 bg-qr-surface p-6 text-center shadow-qr-card">
                {/* Subtle confetti-free champagne-gold shimmer sweep */}
                {!prefersReducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-qr-gold-soft to-transparent"
                    initial={{ x: '-140%' }}
                    animate={{ x: '260%' }}
                    transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
                  />
                )}

                <div className="relative space-y-4">
                  <AnimatedSuccessMark reducedMotion={prefersReducedMotion} />

                  <div className="space-y-1">
                    <p className="text-12 font-medium uppercase tracking-[0.08em] text-qr-gold-ink">
                      Payment Confirmed
                    </p>
                    <h2 className="font-qr-display text-32 font-bold tabular-nums text-qr-ink-primary">
                      {formatCurrency(payment.amount, currencyOptions)}
                    </h2>
                    <p className="text-13 text-qr-ink-secondary">{branding.name}</p>
                  </div>

                  <div className="space-y-2 rounded-qr-control border border-qr-hairline bg-qr-surface-2/70 p-4 text-left text-13">
                    {payment.transactionRef && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-qr-ink-secondary">Transaction ref</span>
                        <span className="font-mono text-12 font-medium tabular-nums text-qr-ink-primary">
                          {payment.transactionRef}
                        </span>
                      </div>
                    )}
                    {paidTimestamp && (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-qr-ink-secondary">Paid at</span>
                        <span className="tabular-nums text-qr-ink-primary">{paidTimestamp}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-qr-ink-secondary">Payment ID</span>
                      <span className="truncate font-mono text-12 text-qr-ink-muted">
                        {payment.paymentId}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 pt-1">
                    {isSafeHttpUrl(payment.receiptUrl) && (
                      <Button
                        fullWidth
                        size="lg"
                        rightIcon={<ExternalLink className="h-4 w-4" />}
                        onClick={() => {
                          if (payment.receiptUrl === '/qr/bill' || payment.receiptUrl === '/bill') {
                            navigate('/qr/bill');
                            return;
                          }
                          window.open(payment.receiptUrl!, '_blank', 'noopener,noreferrer');
                        }}
                      >
                        Download / View receipt
                      </Button>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <Button
                        variant="secondary"
                        size="lg"
                        leftIcon={<Printer className="h-4 w-4" />}
                        onClick={() => {
                          triggerHaptic(6);
                          window.print();
                        }}
                      >
                        Print
                      </Button>
                      <Button
                        variant={isSafeHttpUrl(payment.receiptUrl) ? 'secondary' : 'primary'}
                        size="lg"
                        leftIcon={<Receipt className="h-4 w-4" />}
                        onClick={() => navigate('/qr/bill')}
                      >
                        Bill summary
                      </Button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Live Table Session Status (Read-only; customer never closes or frees table) */}
              <section className="rounded-qr-card border border-qr-hairline bg-qr-surface p-5 shadow-qr-card">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-13 font-medium text-qr-ink-secondary">Table status</span>
                  <StatusBadge status={sessionStatus ?? 'NEEDS_CLEANING'} />
                </div>
                <p className="mt-2.5 text-13 leading-relaxed text-qr-ink-secondary">
                  Thank you. Our team will reset your table shortly.
                </p>
              </section>
            </div>
          )}

        {/* 3. Failure / Cancelled State */}
        {token &&
          !statusQuery.isLoading &&
          !statusQuery.isError &&
          payment &&
          (payment.status === 'FAILED' || payment.status === 'CANCELLED') && (
            <section className="space-y-5 rounded-qr-card border border-qr-semantic-danger/20 bg-qr-surface p-6 text-center shadow-qr-card">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-qr-semantic-danger-soft text-qr-semantic-danger">
                <AlertCircle className="h-7 w-7" />
              </div>

              <div className="space-y-1.5">
                <h2 className="font-qr-display text-20 font-bold text-qr-ink-primary">
                  {payment.status === 'CANCELLED' ? 'Payment cancelled' : 'Payment not completed'}
                </h2>
                <p className="mx-auto max-w-[300px] text-13 leading-relaxed text-qr-ink-secondary">
                  {payment.failureReason ?? 'The payment was not completed.'}
                </p>
              </div>

              <div className="rounded-qr-control border border-qr-hairline bg-qr-surface-2 p-3.5 text-12 leading-relaxed text-qr-ink-secondary">
                No payment was confirmed for this attempt. You can safely return to your bill and
                choose a payment method again.
              </div>

              <Button fullWidth size="lg" onClick={() => navigate('/qr/bill')}>
                Try again
              </Button>
            </section>
          )}
      </div>
    </div>
  );
}

export default PaymentStatusPage;
