/**
 * Public QR table entry and occupied-table join-code verification screen.
 *
 * Resolves the scanned table token against `/api/public/t/{token}`, isolates guest state/caches
 * whenever the table/session/restaurant changes, and renders the restaurant's own logo and name
 * above the 6-character join-code form.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { KeyRound, QrCode, RotateCw, UtensilsCrossed } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { isApiError } from '@/features/qr-ordering/api/client';
import { getSessionInfo, joinTableSession, resolveTableToken } from '@/features/qr-ordering/api/endpoints';
import { joinTableInputSchema } from '@/features/qr-ordering/api/schemas';
import { queryClient } from '@/features/qr-ordering/app/queryClient';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { ImageWithPlaceholder } from '@/features/qr-ordering/components/ui/ImageWithPlaceholder';
import { JoinCodeInput } from '@/features/qr-ordering/features/session/JoinCodeInput';
import { applyRestaurantBranding, DEFAULT_BRANDING } from '@/features/qr-ordering/lib/branding';
import { isMockModeEnabled } from '@/features/qr-ordering/lib/env';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { GENTLE_SPRING } from '@/features/qr-ordering/lib/motion';
import { useCartStore } from '@/features/qr-ordering/store/cartStore';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import type { EntryResponse } from '@/features/qr-ordering/types/api';

const CART_STORAGE_KEY = 'table-qr-cart';

type EntryPhase =
  | { status: 'validating' }
  | { status: 'join-required'; entry: EntryResponse }
  | { status: 'error'; title: string; reason: string; retryable: boolean };

function performTableIsolationReset(): void {
  useSessionStore.getState().resetForTableChange();
  queryClient.clear();
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
  useCartStore.getState().clearExternalUpdate();
  useCartStore.getState().rotateIdempotencyKey();
}

function hasSessionIdentityMismatch(incoming: {
  sessionId?: string | null;
  tableId?: string | null;
  restaurantId?: string | null;
}): boolean {
  const stored = useSessionStore.getState();
  if (stored.sessionId && incoming.sessionId && stored.sessionId !== incoming.sessionId) {
    return true;
  }
  if (stored.tableId && incoming.tableId && stored.tableId !== incoming.tableId) {
    return true;
  }
  if (
    stored.restaurantId &&
    incoming.restaurantId &&
    stored.restaurantId !== incoming.restaurantId
  ) {
    return true;
  }
  return false;
}

function formatTableLabel(label?: string | null): string | null {
  if (!label) return null;
  const trimmed = label.trim();
  if (!trimmed) return null;
  return /^table\b/i.test(trimmed) ? trimmed : `Table ${trimmed}`;
}

export function EntryPage() {
  const { token: routeToken, tableToken } = useParams<{ token?: string; tableToken?: string }>();
  const token = routeToken ?? tableToken;
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const storedBranding = useSessionStore((s) => s.branding);
  const storedToken = useSessionStore((s) => s.qrToken);

  const [phase, setPhase] = useState<EntryPhase>({ status: 'validating' });
  const [attempt, setAttempt] = useState(0);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [isJoining, setIsJoining] = useState(false);
  const joinController = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!token) {
      setPhase({
        status: 'error',
        title: 'Invalid table QR link',
        reason: 'No table token was found in this link. Please scan the QR code on your table.',
        retryable: false,
      });
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const runEntryFlow = async () => {
      setPhase({ status: 'validating' });
      setJoinCode('');
      setJoinError(null);

      const stored = useSessionStore.getState();

      // Enforce table isolation if user switched to a different QR token
      if (stored.token && stored.qrToken !== token) {
        performTableIsolationReset();
      } else if (isMockModeEnabled() && stored.token && stored.qrToken === token && stored.sessionId) {
        // Session resume on refresh: validate active session before creating a duplicate
        try {
          const info = await getSessionInfo(controller.signal);
          if (cancelled || controller.signal.aborted) return;

          if (info.status !== 'CLOSED') {
            if (hasSessionIdentityMismatch(info)) {
              performTableIsolationReset();
              throw new Error('Session changed');
            }
            useSessionStore.getState().applyEntryData(info);
            navigate(isMockModeEnabled() ? '/qr' : '/qr/menu', { replace: true });
            return;
          }
          performTableIsolationReset();
        } catch {
          if (cancelled || controller.signal.aborted) return;
          performTableIsolationReset();
        }
      }

      try {
        const res = await resolveTableToken(token, controller.signal);
        if (cancelled || controller.signal.aborted) return;

        if (!res.valid) {
          performTableIsolationReset();
          setPhase({
            status: 'error',
            title: 'Table QR unavailable',
            reason:
              res.reason?.trim() ||
              'This table QR code has expired or is no longer active. Please scan again or ask your server.',
            retryable: false,
          });
          return;
        }

        if (
          hasSessionIdentityMismatch({
            sessionId: res.session?.sessionId,
            tableId: res.session?.tableId,
            restaurantId: res.session?.restaurantId,
          })
        ) {
          performTableIsolationReset();
        }

        if (!res.joinRequired) {
          if (!res.token || !res.session) throw new Error('Guest session was not issued. Scan again.');
          useSessionStore.getState().applyEntryData(res, res.token);
          navigate(isMockModeEnabled() ? '/qr' : '/qr/menu', { replace: true });
          return;
        }

        const previewBranding = res.session?.branding ?? res.branding;
        if (useSessionStore.getState().token) performTableIsolationReset();
        if (previewBranding) {
          applyRestaurantBranding(previewBranding);
        }

        setPhase({ status: 'join-required', entry: res });
      } catch (err) {
        if (cancelled || controller.signal.aborted) return;
        performTableIsolationReset();
        const message = isApiError(err)
          ? err.model.message
          : 'We could not connect to your table right now.';
        const retryable = isApiError(err) ? err.model.retryable || err.model.status === 0 : true;
        setPhase({
          status: 'error',
          title: 'Unable to open table',
          reason: message,
          retryable,
        });
      }
    };

    void runEntryFlow();

    return () => {
      cancelled = true;
      controller.abort();
      joinController.current?.abort();
    };
  }, [token, attempt, navigate]);

  const submitJoinCode = useCallback(
    async (rawCode?: string) => {
      if (!token || isJoining) return;

      const candidate = (rawCode ?? joinCode).trim().toUpperCase();
      if (candidate.length < 6) {
        setJoinError('Please enter all 6 characters of your table code.');
        setShakeKey((k) => k + 1);
        triggerHaptic([14, 40, 14]);
        return;
      }

      const parsed = joinTableInputSchema.safeParse({ joinCode: candidate });
      if (!parsed.success) {
        setJoinError(parsed.error.issues[0]?.message ?? 'Enter a valid 6-character table code.');
        setShakeKey((k) => k + 1);
        triggerHaptic([14, 40, 14]);
        return;
      }

      setIsJoining(true);
      setJoinError(null);
      const controller = new AbortController();
      joinController.current = controller;

      try {
        const joinRes = await joinTableSession(token, { joinCode: parsed.data.joinCode }, controller.signal);
        if (controller.signal.aborted) return;
        if (!joinRes.valid) {
          setJoinError(
            joinRes.reason?.trim() || 'That table code does not match. Please check and try again.',
          );
          setShakeKey((k) => k + 1);
          triggerHaptic([14, 40, 14]);
          return;
        }

        if (
          hasSessionIdentityMismatch({
            sessionId: joinRes.session?.sessionId,
            tableId: joinRes.session?.tableId,
            restaurantId: joinRes.session?.restaurantId,
          })
        ) {
          performTableIsolationReset();
        }

        if (!joinRes.token || !joinRes.session) throw new Error('Guest session was not issued. Try again.');
        useSessionStore.getState().applyEntryData(joinRes, joinRes.token);
        triggerHaptic(10);
        navigate(isMockModeEnabled() ? '/qr' : '/qr/menu', { replace: true });
      } catch (err) {
        if (controller.signal.aborted) return;
        const message = isApiError(err)
          ? err.model.message
          : 'Could not verify the table code. Please try again.';
        setJoinError(message);
        setShakeKey((k) => k + 1);
        triggerHaptic([14, 40, 14]);
      } finally {
        if (joinController.current === controller) { joinController.current = null; setIsJoining(false); }
      }
    },
    [token, isJoining, joinCode, navigate],
  );

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitJoinCode();
  };

  if (phase.status === 'validating') {
    const showStoredBrand = storedToken === token && storedBranding.name !== DEFAULT_BRANDING.name;
    const displayName = showStoredBrand ? storedBranding.name : 'Opening your table';
    const displayTagline =
      (showStoredBrand ? storedBranding.tagline : null) ??
      'Connecting securely to your table session';

    return (
      <div className="flex min-h-[86dvh] flex-col items-center justify-center px-6 py-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-qr-card border border-qr-hairline bg-qr-surface shadow-sm">
          {showStoredBrand && storedBranding.logoUrl ? (
            <ImageWithPlaceholder
              src={storedBranding.logoUrl}
              alt={displayName}
              aspectRatio="square"
              className="h-full w-full"
              priority
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-qr-surface-2 text-qr-ink-primary">
              <UtensilsCrossed className="h-6 w-6 stroke-[1.6]" />
            </div>
          )}
        </div>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={GENTLE_SPRING}
          className="mt-6 max-w-[280px] space-y-1.5"
        >
          <h1 className="font-display text-22 font-semibold text-qr-ink-primary">{displayName}</h1>
          <p className="text-14 leading-relaxed text-qr-ink-secondary">{displayTagline}</p>
        </motion.div>

        <div aria-hidden="true" className="mt-7 h-1 w-28 overflow-hidden rounded-full bg-qr-surface-2">
          <div className="skeleton-shimmer h-full w-full rounded-full" />
        </div>
      </div>
    );
  }

  if (phase.status === 'error') {
    return (
      <div className="flex min-h-[84dvh] flex-col items-center justify-center px-5 py-10">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={GENTLE_SPRING}
          role="alert"
          className="w-full rounded-qr-card border border-qr-hairline bg-qr-surface p-6 text-center"
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-qr-card border border-qr-hairline bg-qr-surface-2 text-qr-ink-primary">
            <QrCode className="h-5 w-5 stroke-[1.6]" />
          </div>

          <h1 className="font-display text-20 font-semibold text-qr-ink-primary">{phase.title}</h1>
          <p className="mt-2 text-14 leading-relaxed text-qr-ink-secondary">{phase.reason}</p>

          <p className="mt-5 rounded-qr-control border border-qr-hairline bg-qr-surface-2 px-4 py-3 text-left text-13 leading-relaxed text-qr-ink-secondary">
            Point your camera at the QR code on your table to rescan, or ask your server for help.
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            {phase.retryable && (
              <Button
                fullWidth
                leftIcon={<RotateCw className="h-4 w-4" />}
                onClick={() => setAttempt((a) => a + 1)}
              >
                Try Again
              </Button>
            )}
            {isMockModeEnabled() && <Button
              fullWidth
              variant={phase.retryable ? 'secondary' : 'primary'}
              onClick={() => {
                useSessionStore.getState().enterBrowseMode();
                navigate('/qr', { replace: true });
              }}
            >
              Continue Without Scanning QR
            </Button>}
            <Button fullWidth variant="ghost" onClick={() => navigate('/qr', { replace: true })}>
              Back to Home
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  const entryBranding = phase.entry.session?.branding ?? phase.entry.branding;
  const tableDisplay = formatTableLabel(phase.entry.session?.tableLabel ?? phase.entry.tableLabel);

  return (
    <div className="flex min-h-[86dvh] flex-col justify-center px-5 py-10">
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={GENTLE_SPRING}
        className="w-full rounded-qr-card border border-qr-hairline bg-qr-surface p-6"
      >
        {/* Restaurant & Table Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-qr-card border border-qr-hairline bg-qr-surface-2">
            {entryBranding?.logoUrl ? (
              <ImageWithPlaceholder
                src={entryBranding.logoUrl}
                alt={entryBranding.name}
                aspectRatio="square"
                className="h-full w-full"
                priority
              />
            ) : (
              <KeyRound className="h-5 w-5 text-qr-accent-ink stroke-[1.6]" />
            )}
          </div>

          {entryBranding?.name && (
            <p className="mt-3 text-13 font-medium text-qr-ink-secondary">{entryBranding.name}</p>
          )}

          {tableDisplay && (
            <span className="mt-1.5 inline-flex items-center rounded-full border border-qr-hairline bg-qr-surface-2 px-2.5 py-0.5 text-12 font-medium text-qr-ink-primary">
              {tableDisplay}
            </span>
          )}

          <h1 className="mt-4 font-display text-22 font-semibold text-qr-ink-primary">
            Join your table
          </h1>
          <p className="mt-1.5 max-w-[280px] text-13 leading-relaxed text-qr-ink-secondary">
            Shown on the first device, or ask your server.
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="mt-6 space-y-5" noValidate>
          <JoinCodeInput
            value={joinCode}
            onChange={(next) => {
              setJoinCode(next);
              if (joinError) setJoinError(null);
            }}
            onComplete={(completed) => {
              void submitJoinCode(completed);
            }}
            disabled={isJoining}
            error={joinError}
            shakeKey={shakeKey}
          />

          <div className="min-h-[20px] text-center" aria-live="polite">
            {joinError ? (
              <p role="alert" className="text-13 font-medium text-qr-semantic-danger">
                {joinError}
              </p>
            ) : (
              <p className="text-12 text-qr-ink-muted">
                Enter the 6-character code to sync your cart
                {import.meta.env.DEV && isMockModeEnabled() ? ' (Demo code: AURE84)' : ''}
              </p>
            )}
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={isJoining}
            disabled={joinCode.length < 6 || isJoining}
          >
            Join Table
          </Button>

          {isMockModeEnabled() && <Button
            type="button"
            variant="ghost"
            fullWidth
            disabled={isJoining}
            onClick={() => {
              useSessionStore.getState().enterBrowseMode();
              navigate('/qr', { replace: true });
            }}
          >
            Continue Without Scanning QR
          </Button>}
        </form>

        <div className="mt-8 flex items-center justify-center gap-1.5 text-11 text-qr-ink-muted">
          <span>Powered by</span>
          <img
            src="/images/eatinsite-logo.webp"
            alt="eatinsite"
            className="h-4 w-auto object-contain mix-blend-multiply opacity-85"
          />
        </div>
      </motion.div>
    </div>
  );
}

export default EntryPage;
