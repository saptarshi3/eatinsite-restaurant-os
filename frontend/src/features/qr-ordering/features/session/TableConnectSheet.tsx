import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { KeyRound, QrCode, UtensilsCrossed } from 'lucide-react';
import { addCartItem, joinTableSession, resolveTableToken } from '@/features/qr-ordering/api/endpoints';
import { isApiError } from '@/features/qr-ordering/api/client';
import { joinTableInputSchema } from '@/features/qr-ordering/api/schemas';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { Sheet } from '@/features/qr-ordering/components/ui/Sheet';
import { JoinCodeInput } from '@/features/qr-ordering/features/session/JoinCodeInput';
import { isMockModeEnabled } from '@/features/qr-ordering/lib/env';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { useCartStore } from '@/features/qr-ordering/store/cartStore';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { EntryResponse } from '@/features/qr-ordering/types/api';

export interface TableConnectSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function extractTokenInput(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/\/t\/([^/?#]+)/i);
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
  return trimmed;
}

export function TableConnectSheet({ open, onOpenChange }: TableConnectSheetProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const mockMode = isMockModeEnabled();

  const applyEntryData = useSessionStore((s) => s.applyEntryData);
  const addToast = useUiStore((s) => s.addToast);

  const [tokenInput, setTokenInput] = useState('');
  const [step, setStep] = useState<'token' | 'join'>('token');
  const [pendingToken, setPendingToken] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setStep('token');
    setPendingToken('');
    setJoinCode('');
    setError(null);
    setIsSubmitting(false);
  };

  const syncLocalCartToTable = async () => {
    const localItems = useCartStore.getState().localCart.items;
    if (localItems.length === 0) return;

    let syncedCount = 0;
    for (const item of localItems) {
      try {
        await addCartItem({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          notes: item.notes ?? undefined,
          selectedModifiers: item.selectedModifiers,
        });
        syncedCount += 1;
      } catch {
        // Continue syncing remaining items if an item is unavailable on the table menu
      }
    }

    useCartStore.getState().clearLocalCart();
    void queryClient.invalidateQueries({ queryKey: ['cart'] });

    if (syncedCount > 0) {
      addToast({
        title: `Synced ${syncedCount} ${syncedCount === 1 ? 'dish' : 'dishes'} to table cart`,
        variant: 'success',
      });
    }
  };

  const finalizeSession = async (entry: EntryResponse, rawToken: string) => {
    applyEntryData(entry, entry.token ?? rawToken);
    await syncLocalCartToTable();
    void queryClient.invalidateQueries({ queryKey: ['session'] });
    void queryClient.invalidateQueries({ queryKey: ['orders'] });
    void queryClient.invalidateQueries({ queryKey: ['menu'] });
    triggerHaptic(12);
    addToast({
      title: `Connected to ${entry.session?.tableLabel ?? entry.tableLabel ?? 'your table'}`,
      variant: 'success',
    });
    resetForm();
    onOpenChange(false);
  };

  const connectWithToken = async (raw: string) => {
    const resolved = extractTokenInput(raw);
    if (!resolved) {
      setError('Enter the table code or QR link from your table.');
      return;
    }

    if (!mockMode) {
      resetForm();
      onOpenChange(false);
      navigate(`/qr/t/${encodeURIComponent(resolved)}`);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const entry = await resolveTableToken(resolved);
      if (!entry.valid) {
        setError(entry.reason ?? 'This table code is invalid or expired.');
        return;
      }
      if (entry.joinRequired) {
        setPendingToken(resolved);
        setStep('join');
        return;
      }
      await finalizeSession(entry, resolved);
    } catch (err) {
      setError(
        isApiError(err) ? err.model.message : 'Unable to verify table code. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTokenSubmit = (e: FormEvent) => {
    e.preventDefault();
    void connectWithToken(tokenInput);
  };

  const submitJoinCode = async (code: string) => {
    const validation = joinTableInputSchema.safeParse({ joinCode: code });
    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? 'Enter the 6-character table code.');
      setShakeKey((k) => k + 1);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const entry = await joinTableSession(pendingToken, {
        joinCode: validation.data.joinCode.toUpperCase(),
      });
      if (!entry.valid || entry.joinRequired) {
        setError(entry.reason ?? 'Could not join table. Check the code and try again.');
        setShakeKey((k) => k + 1);
        return;
      }
      await finalizeSession(entry, pendingToken);
    } catch (err) {
      setError(isApiError(err) ? err.model.message : 'Invalid table code. Please try again.');
      setShakeKey((k) => k + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) resetForm();
        onOpenChange(next);
      }}
      title={step === 'token' ? 'Connect to your table' : 'Enter table join code'}
      description={
        step === 'token'
          ? 'Enter your table QR code or link to place orders and share your cart.'
          : 'Shown on the first guest device at your table, or ask your waiter.'
      }
    >
      {step === 'token' ? (
        <div className="space-y-4 pt-1">
          <form onSubmit={handleTokenSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="table-token-input"
                className="mb-1.5 block text-13 font-medium text-qr-ink-secondary"
              >
                Table QR code or link
              </label>
              <div className="relative">
                <QrCode
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-qr-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id="table-token-input"
                  type="text"
                  value={tokenInput}
                  onChange={(e) => {
                    setTokenInput(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="e.g. table-12 or paste QR link"
                  disabled={isSubmitting}
                  className="min-h-[48px] w-full rounded-qr-control border border-qr-hairline bg-qr-surface-2 pl-10 pr-4 text-[16px] text-qr-ink-primary placeholder:text-qr-ink-muted focus:border-qr-accent focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-13 font-medium text-qr-semantic-danger">
                {error}
              </p>
            )}

            <Button type="submit" fullWidth loading={isSubmitting} disabled={!tokenInput.trim()}>
              Connect to Table
            </Button>
          </form>

          {mockMode && (
            <div className="border-t border-qr-hairline pt-4">
              <p className="mb-2 text-12 font-medium text-qr-ink-muted">Demo Environment</p>
              <Button
                variant="secondary"
                fullWidth
                leftIcon={<UtensilsCrossed className="h-4 w-4" />}
                disabled={isSubmitting}
                onClick={() => void connectWithToken('table-12')}
              >
                Connect to Demo Table 12
              </Button>
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitJoinCode(joinCode);
          }}
          className="space-y-4 pt-1"
        >
          <div className="flex items-center justify-center gap-2 text-13 text-qr-ink-secondary">
            <KeyRound className="h-4 w-4 text-qr-accent-ink" aria-hidden="true" />
            <span>Enter 6-character table code</span>
          </div>

          <JoinCodeInput
            value={joinCode}
            onChange={(next) => {
              setJoinCode(next);
              if (error) setError(null);
            }}
            onComplete={(completed) => void submitJoinCode(completed)}
            disabled={isSubmitting}
            error={error}
            shakeKey={shakeKey}
          />

          {import.meta.env.DEV && mockMode && <p className="text-center text-12 text-qr-ink-muted">Demo code: AURE84</p>}

          {error && (
            <p role="alert" className="text-center text-13 font-medium text-qr-semantic-danger">
              {error}
            </p>
          )}

          <div className="flex gap-2.5">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              disabled={isSubmitting}
              onClick={() => {
                setStep('token');
                setJoinCode('');
                setError(null);
              }}
            >
              Back
            </Button>
            <Button
              type="submit"
              fullWidth
              loading={isSubmitting}
              disabled={joinCode.length < 6 || isSubmitting}
            >
              Join Table
            </Button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
