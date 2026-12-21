import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Clock, Copy, KeyRound, RotateCw } from 'lucide-react';
import { isApiError } from '@/features/qr-ordering/api/client';
import { getSessionJoinCode } from '@/features/qr-ordering/api/endpoints';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { Sheet } from '@/features/qr-ordering/components/ui/Sheet';
import { Skeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';

export interface JoinCodeSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatExpiryTime(expiresAt?: string | null): string | null {
  if (!expiresAt) return null;
  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) return null;

  try {
    const timeText = new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(parsed);
    return `Valid until ${timeText}`;
  } catch {
    return null;
  }
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy copy fallback
    }
  }

  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function JoinCodeSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4 py-2">
      <div className="rounded-qr-card border border-qr-hairline bg-qr-surface-2 p-6 text-center">
        <Skeleton className="mx-auto h-3.5 w-28" rounded="full" />
        <div className="mt-4 flex justify-center gap-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-12 w-10" rounded="control" />
          ))}
        </div>
        <Skeleton className="mx-auto mt-4 h-3.5 w-36" rounded="full" />
      </div>
      <Skeleton className="h-12 w-full" rounded="control" />
    </div>
  );
}

export function JoinCodeSheet({ open, onOpenChange }: JoinCodeSheetProps) {
  const sessionId = useSessionStore((s) => s.sessionId);
  const token = useSessionStore((s) => s.token);
  const storedJoinCode = useSessionStore((s) => s.joinCode);
  const setJoinCode = useSessionStore((s) => s.setJoinCode);
  const tableLabel = useSessionStore((s) => s.tableLabel);
  const branding = useSessionStore((s) => s.branding);

  const addToast = useUiStore((s) => s.addToast);
  const [copied, setCopied] = useState(false);

  const hasSession = Boolean(sessionId && token);

  const joinCodeQuery = useQuery({
    queryKey: ['session', 'join-code', sessionId],
    queryFn: ({ signal }) => getSessionJoinCode(signal),
    enabled: open && hasSession,
    staleTime: 15_000,
  });

  useEffect(() => {
    const freshCode = joinCodeQuery.data?.joinCode?.trim();
    if (freshCode && freshCode !== storedJoinCode) {
      setJoinCode(freshCode);
    }
  }, [joinCodeQuery.data?.joinCode, storedJoinCode, setJoinCode]);

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  const activeCode = (joinCodeQuery.data?.joinCode ?? storedJoinCode ?? '').trim().toUpperCase();
  const expiryText = formatExpiryTime(joinCodeQuery.data?.expiresAt);

  const handleCopy = async () => {
    if (!activeCode) return;
    const ok = await copyTextToClipboard(activeCode);
    if (ok) {
      triggerHaptic(10);
      setCopied(true);
      addToast({
        title: 'Table code copied',
        description: 'Share it with guests at your table.',
        variant: 'success',
      });
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      addToast({
        title: 'Could not copy code',
        description: `Please read the code aloud: ${activeCode}`,
        variant: 'warning',
      });
    }
  };

  const sheetDescription = tableLabel
    ? `${branding.name} · ${/^table\b/i.test(tableLabel.trim()) ? tableLabel : `Table ${tableLabel}`}`
    : 'Invite guests at your table';

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Share Table Code"
      description={sheetDescription}
    >
      {!hasSession ? (
        <div className="py-2">
          <EmptyState
            icon={<KeyRound className="h-5 w-5" />}
            title="No active table session"
            description="Scan your table QR code first to share a table code with guests."
          />
        </div>
      ) : joinCodeQuery.isPending && !activeCode ? (
        <JoinCodeSkeleton />
      ) : joinCodeQuery.isError && !activeCode ? (
        <div className="py-2">
          <ErrorState
            title="Unable to load table code"
            message={
              isApiError(joinCodeQuery.error)
                ? joinCodeQuery.error.model.message
                : 'We could not retrieve your table code right now.'
            }
            onRetry={() => void joinCodeQuery.refetch()}
            retrying={joinCodeQuery.isFetching}
          />
        </div>
      ) : (
        <div className="space-y-4 py-1">
          <div className="rounded-qr-card border border-qr-hairline bg-gradient-to-b from-qr-surface-2/80 to-qr-surface p-5 text-center shadow-qr-card">
            <p className="text-12 font-semibold uppercase tracking-[0.12em] text-qr-ink-muted">
              Active Table Code
            </p>

            <div
              aria-label={`Table code ${activeCode.split('').join(' ')}`}
              className="mt-3.5 flex items-center justify-center gap-1.5 sm:gap-2"
            >
              {activeCode.split('').map((char, index) => (
                <span
                  key={`${char}-${index}`}
                  className="flex h-12 w-10 items-center justify-center rounded-qr-control border border-qr-hairline-strong bg-qr-surface font-mono text-[24px] font-bold tracking-[0.04em] text-qr-ink-primary shadow-sm"
                >
                  {char}
                </span>
              ))}
            </div>

            {expiryText && (
              <p className="mt-3.5 inline-flex items-center justify-center gap-1.5 rounded-full bg-qr-gold-soft px-3 py-1 text-12 font-medium text-qr-gold-ink">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{expiryText}</span>
              </p>
            )}

            {joinCodeQuery.isError && activeCode && (
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => void joinCodeQuery.refetch()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-qr-control px-3 text-12 font-medium text-qr-ink-secondary underline-offset-2 hover:text-qr-ink-primary hover:underline"
                >
                  <RotateCw className="h-3 w-3" />
                  <span>Showing saved code · Tap to refresh</span>
                </button>
              </div>
            )}
          </div>

          <p className="px-1 text-center text-13 leading-relaxed text-qr-ink-secondary">
            Share this code with guests at your table so everyone can browse and add to the shared
            cart.
          </p>

          <Button
            fullWidth
            size="lg"
            onClick={() => void handleCopy()}
            leftIcon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          >
            {copied ? 'Copied' : 'Copy Code'}
          </Button>
        </div>
      )}
    </Sheet>
  );
}
