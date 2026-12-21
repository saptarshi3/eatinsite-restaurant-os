import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, CheckCircle2, Info } from 'lucide-react';
import { createServiceRequest, getServiceRequests, getSessionInfo } from '@/features/qr-ordering/api/endpoints';
import { isApiError } from '@/features/qr-ordering/api/client';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { Chip } from '@/features/qr-ordering/components/ui/Chip';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { Sheet } from '@/features/qr-ordering/components/ui/Sheet';
import { ListRowSkeleton, Skeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { ServiceRequestProgressCard } from '@/features/qr-ordering/features/service/ServiceRequestProgressCard';
import {
  DEFAULT_SERVICE_CATEGORIES,
  formatServiceTime,
  isPendingServiceRequest,
  notifyServiceRequestTransition,
  parseServiceWsPayload,
} from '@/features/qr-ordering/features/service/serviceUtils';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { wsManager } from '@/features/qr-ordering/lib/wsManager';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { ServiceRequest, ServiceRequestStatus } from '@/features/qr-ordering/types/api';

export interface CallWaiterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MAX_NOTE_LENGTH = 200;

export function CallWaiterSheet({ open, onOpenChange }: CallWaiterSheetProps) {
  const queryClient = useQueryClient();

  const token = useSessionStore((s) => s.token);
  const sessionId = useSessionStore((s) => s.sessionId);
  const tableLabel = useSessionStore((s) => s.tableLabel);
  const locale = useSessionStore((s) => s.branding.currencyLocale);

  const wsStatus = useUiStore((s) => s.wsStatus);
  const callWaiterDefaultType = useUiStore((s) => s.callWaiterDefaultType);
  const addToast = useUiStore((s) => s.addToast);

  const hasSession = Boolean(token && sessionId);

  const requestsQuery = useQuery({
    queryKey: ['service-requests'],
    queryFn: ({ signal }) => getServiceRequests(signal),
    enabled: open && hasSession,
    refetchInterval: open && hasSession && wsStatus !== 'connected' ? 5000 : false,
  });

  const sessionQuery = useQuery({
    queryKey: ['session'],
    queryFn: ({ signal }) => getSessionInfo(signal),
    enabled: open && hasSession,
    staleTime: 60_000,
  });

  const categories = useMemo(() => {
    const serverCategories = sessionQuery.data?.serviceCategories;
    if (serverCategories && serverCategories.length > 0) {
      return serverCategories;
    }
    return DEFAULT_SERVICE_CATEGORIES;
  }, [sessionQuery.data?.serviceCategories]);

  const [selectedType, setSelectedType] = useState<string>(DEFAULT_SERVICE_CATEGORIES[0]!.type);
  const [note, setNote] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Sync preselected category whenever sheet opens or default type changes
  useEffect(() => {
    if (!open) return;
    setSubmitError(null);

    if (callWaiterDefaultType) {
      const normalized = callWaiterDefaultType.trim().toLowerCase();
      const matched = categories.find(
        (cat) => cat.type.toLowerCase() === normalized || cat.label.toLowerCase() === normalized,
      );
      if (matched) {
        setSelectedType(matched.type);
        return;
      }
    }

    setSelectedType((prev) => {
      if (categories.some((cat) => cat.type === prev)) {
        return prev;
      }
      return categories[0]?.type ?? prev;
    });
  }, [open, callWaiterDefaultType, categories]);

  // Monitor WebSocket updates for service request status changes
  useEffect(() => {
    const unsubscribe = wsManager.subscribe((event) => {
      if (event.type !== 'SERVICE_REQUEST_UPDATED') return;
      const parsed = parseServiceWsPayload(event.payload);
      if (parsed.status === 'ACKNOWLEDGED' || parsed.status === 'RESOLVED') {
        const cached = queryClient.getQueryData<ServiceRequest[]>(['service-requests']);
        const matched = parsed.id ? cached?.find((r) => r.id === parsed.id) : undefined;
        notifyServiceRequestTransition(
          parsed.id ?? event.timestamp,
          parsed.status,
          parsed.label ?? matched?.label ?? matched?.type,
          8,
        );
      }
    });
    return unsubscribe;
  }, [queryClient]);

  // Monitor query refetch updates (e.g. during polling fallback) for status transitions
  const prevStatusesRef = useRef<Map<string, ServiceRequestStatus> | null>(null);
  useEffect(() => {
    const requests = requestsQuery.data;
    if (!requests) return;

    if (prevStatusesRef.current === null) {
      prevStatusesRef.current = new Map(requests.map((req) => [req.id, req.status]));
      return;
    }

    const prevMap = prevStatusesRef.current;
    for (const req of requests) {
      const previousStatus = prevMap.get(req.id);
      if (
        previousStatus &&
        previousStatus !== req.status &&
        (req.status === 'ACKNOWLEDGED' || req.status === 'RESOLVED')
      ) {
        notifyServiceRequestTransition(req.id, req.status, req.label ?? req.type, 8);
      }
      prevMap.set(req.id, req.status);
    }
  }, [requestsQuery.data]);

  const sortedRequests = useMemo(() => {
    if (!requestsQuery.data) return [];
    return [...requestsQuery.data].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
  }, [requestsQuery.data]);

  const activePendingRequest = useMemo(
    () => sortedRequests.find(isPendingServiceRequest) ?? null,
    [sortedRequests],
  );

  const recentResolvedRequests = useMemo(
    () => sortedRequests.filter((req) => req.status === 'RESOLVED').slice(0, 2),
    [sortedRequests],
  );

  const createMutation = useMutation({
    mutationFn: (payload: { type: string; note?: string }) => createServiceRequest(payload),
    onSuccess: (created) => {
      setNote('');
      setSubmitError(null);
      triggerHaptic(10);

      queryClient.setQueryData<ServiceRequest[]>(['service-requests'], (prev) => {
        if (!prev) return [created];
        const withoutDup = prev.filter((item) => item.id !== created.id);
        return [created, ...withoutDup];
      });
      void queryClient.invalidateQueries({ queryKey: ['service-requests'] });

      addToast({
        title: 'Your waiter has been notified',
        variant: 'success',
      });
    },
    onError: (error) => {
      const message = isApiError(error)
        ? error.model.message
        : 'Unable to send your request right now. Please try again.';
      setSubmitError(message);
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedType || createMutation.isPending || activePendingRequest || !hasSession) return;
    setSubmitError(null);
    const trimmedNote = note.trim();
    createMutation.mutate({
      type: selectedType,
      ...(trimmedNote ? { note: trimmedNote } : {}),
    });
  };

  const sheetDescription = tableLabel
    ? `Request table service for ${tableLabel}`
    : 'Send a quiet request directly to your floor team';

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Table Assistance"
      description={sheetDescription}
    >
      <div className="space-y-4 pb-2 pt-1">
        {hasSession && requestsQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full" rounded="card" />
            <ListRowSkeleton />
          </div>
        ) : hasSession && requestsQuery.isError ? (
          <ErrorState
            title="Could not check request status"
            message={
              isApiError(requestsQuery.error)
                ? requestsQuery.error.model.message
                : 'Please try loading your table requests again.'
            }
            onRetry={() => void requestsQuery.refetch()}
            retrying={requestsQuery.isRefetching}
          />
        ) : activePendingRequest ? (
          <div className="space-y-4">
            <ServiceRequestProgressCard request={activePendingRequest} />
            <Button variant="secondary" fullWidth onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!hasSession && (
              <div className="flex items-start gap-2.5 rounded-qr-control border border-qr-hairline bg-qr-surface-2 p-3 text-13 text-qr-ink-secondary">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-qr-ink-muted" />
                <span>Scan your table QR code to send a request to your server.</span>
              </div>
            )}

            {/* Category Chips */}
            <div>
              <p className="mb-2.5 text-12 font-semibold uppercase tracking-[0.08em] text-qr-ink-muted">
                How can we help?
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Assistance categories">
                {categories.map((category) => (
                  <Chip
                    key={category.type}
                    pill
                    selected={selectedType === category.type}
                    onClick={() => setSelectedType(category.type)}
                    disabled={createMutation.isPending}
                  >
                    {category.label}
                  </Chip>
                ))}
              </div>
            </div>

            {/* Optional Note */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="call-waiter-note"
                  className="text-13 font-medium text-qr-ink-secondary"
                >
                  Additional note <span className="text-qr-ink-muted">(optional)</span>
                </label>
                <span className="tabular-nums text-12 text-qr-ink-muted">
                  {note.length}/{MAX_NOTE_LENGTH}
                </span>
              </div>
              <textarea
                id="call-waiter-note"
                rows={3}
                maxLength={MAX_NOTE_LENGTH}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={createMutation.isPending || !hasSession}
                placeholder="e.g., Extra napkins, chilled water, or quick question"
                className="w-full resize-none rounded-qr-control border border-qr-hairline bg-qr-surface-2/60 p-3.5 text-[16px] leading-snug text-qr-ink-primary placeholder:text-qr-ink-muted transition-colors focus:border-qr-accent focus:bg-qr-surface focus:outline-none disabled:opacity-50"
              />
            </div>

            {submitError && (
              <p role="alert" className="text-13 text-qr-semantic-danger">
                {submitError}
              </p>
            )}

            <Button
              type="submit"
              fullWidth
              loading={createMutation.isPending}
              disabled={!hasSession || !selectedType || createMutation.isPending}
              leftIcon={<BellRing className="h-4 w-4" />}
            >
              Send request
            </Button>

            {recentResolvedRequests.length > 0 && (
              <div className="border-t border-qr-hairline pt-3.5">
                <p className="mb-2 text-12 font-medium uppercase tracking-[0.06em] text-qr-ink-muted">
                  Recent Requests
                </p>
                <div className="space-y-2">
                  {recentResolvedRequests.map((req) => {
                    const resolvedAt = formatServiceTime(req.resolvedAt ?? req.createdAt, locale);
                    return (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-3 rounded-qr-control border border-qr-hairline bg-qr-surface-2/40 px-3 py-2 text-13"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-qr-semantic-success" />
                          <span className="truncate font-medium text-qr-ink-primary">
                            {req.label ?? req.type}
                          </span>
                        </div>
                        {resolvedAt && (
                          <span className="shrink-0 tabular-nums text-12 text-qr-ink-muted">
                            {resolvedAt}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </Sheet>
  );
}
