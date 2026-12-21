import { FormEvent, useEffect, useState } from "react";
import { AlertCircle, Award, CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import { Modal } from "@/components/common/ui";
import {
  CONSENT_CHANNEL_LABEL,
  CONSENT_PURPOSE_OPTIONS,
  CONSENT_STATUS_META,
  DATE_PRESETS,
  fromLocalDateTimeInputValue,
  OPT_IN_SOURCES,
  SEGMENT_META,
  segmentLabel,
  toLocalDateTimeInputValue,
  type ConsentChannel,
  type ConsentStatus,
  type DatePreset,
  type DateRange,
} from "../format";
import type { UpdateConsentRequest } from "../types";

export function ErrorAlert({
  message,
  onRetry,
  className = "",
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 ${className}`}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.75} />
        <span className="break-words">{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
        >
          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
          Retry
        </button>
      )}
    </div>
  );
}

export function LoadingPanel({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      className="card flex min-h-[160px] items-center justify-center gap-2.5 p-6 text-sm text-ink-500"
    >
      <span className="h-2.5 w-2.5 rounded-full bg-brand-600/80" />
      <span>{label}</span>
    </div>
  );
}

export function SegmentBadge({ code }: { code: string }) {
  const meta = SEGMENT_META[code];
  const cls = meta?.badgeClass ?? "bg-cream-100 text-ink-700 border-line";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}
    >
      {segmentLabel(code)}
    </span>
  );
}

export function ConsentBadge({ status }: { status: ConsentStatus }) {
  const meta = CONSENT_STATUS_META[status] ?? CONSENT_STATUS_META.UNSET;
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export function DateRangeControls({
  preset,
  range,
  onPresetChange,
  onCustomChange,
  inactiveDays,
  onInactiveDaysChange,
}: {
  preset: DatePreset;
  range: DateRange;
  onPresetChange: (preset: DatePreset) => void;
  onCustomChange: (range: DateRange) => void;
  inactiveDays?: number;
  onInactiveDaysChange?: (days: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Date range">
        {DATE_PRESETS.map((p) => {
          const active = preset === p.key;
          return (
            <button
              key={p.key}
              type="button"
              aria-pressed={active}
              onClick={() => onPresetChange(p.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-brand-600 text-white"
                  : "border border-line bg-white text-ink-600 hover:border-ink-300 hover:bg-cream-50 hover:text-ink-900"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-end gap-2.5">
        {preset === "custom" && (
          <>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
              From
              <input
                type="date"
                className="input h-9 w-auto py-1 text-xs"
                value={range.from}
                max={range.to || undefined}
                onChange={(e) => onCustomChange({ ...range, from: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
              To
              <input
                type="date"
                className="input h-9 w-auto py-1 text-xs"
                value={range.to}
                min={range.from || undefined}
                onChange={(e) => onCustomChange({ ...range, to: e.target.value })}
              />
            </label>
          </>
        )}

        {typeof inactiveDays === "number" && onInactiveDaysChange && (
          <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
            Inactive after (days)
            <input
              type="number"
              min={1}
              max={3650}
              className="input h-9 w-24 py-1 text-xs tabular-nums"
              value={inactiveDays}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10);
                if (Number.isFinite(parsed) && parsed >= 1) {
                  onInactiveDaysChange(Math.min(3650, parsed));
                }
              }}
            />
          </label>
        )}
      </div>
    </div>
  );
}

export function PhoneVerificationBadge({
  verified,
  method,
}: {
  verified: boolean;
  method?: string | null;
}) {
  if (verified) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 whitespace-nowrap"
        title={method ? `Verified via ${method}` : "Phone verified"}
      >
        <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={1.75} />
        Phone verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-line bg-cream-100 px-1.5 py-0.5 text-[10px] font-medium text-ink-600 whitespace-nowrap">
      <ShieldAlert className="h-3 w-3 shrink-0" strokeWidth={1.75} />
      Unverified
    </span>
  );
}

export function LoyaltyEnrolmentBadge({ enrolled }: { enrolled: boolean }) {
  if (enrolled) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 whitespace-nowrap">
        <Award className="h-3 w-3 shrink-0" strokeWidth={1.75} />
        Loyalty
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md border border-line bg-white px-1.5 py-0.5 text-[10px] font-medium text-ink-500 whitespace-nowrap">
      No loyalty
    </span>
  );
}

export function ConsentOptInModal({
  open,
  customerLabel,
  channel,
  submitting,
  serverError,
  onClose,
  onSubmit,
}: {
  open: boolean;
  customerLabel: string;
  channel: ConsentChannel | null;
  submitting: boolean;
  serverError?: string;
  onClose: () => void;
  onSubmit: (payload: UpdateConsentRequest) => void | Promise<void>;
}) {
  const [source, setSource] = useState<string>(OPT_IN_SOURCES[0].value);
  const [purpose, setPurpose] = useState<string>(CONSENT_PURPOSE_OPTIONS[0]);
  const [evidenceRef, setEvidenceRef] = useState("");
  const [evidenceDescription, setEvidenceDescription] = useState("");
  const [capturedAtLocal, setCapturedAtLocal] = useState(() => toLocalDateTimeInputValue());
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (open) {
      setSource(OPT_IN_SOURCES[0].value);
      setPurpose(CONSENT_PURPOSE_OPTIONS[0]);
      setEvidenceRef("");
      setEvidenceDescription("");
      setCapturedAtLocal(toLocalDateTimeInputValue());
      setValidationError("");
    }
  }, [open, channel]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedSource = source.trim();
    const trimmedPurpose = purpose.trim();
    const trimmedRef = evidenceRef.trim();
    const trimmedDesc = evidenceDescription.trim();
    const capturedAtIso = fromLocalDateTimeInputValue(capturedAtLocal);

    if (!trimmedSource || trimmedSource === "ADMIN_MANUAL") {
      setValidationError("Select a valid evidence source.");
      return;
    }
    if (!trimmedPurpose) {
      setValidationError("Consent purpose is required.");
      return;
    }
    if (!trimmedRef && !trimmedDesc) {
      setValidationError("Provide an evidence reference or description.");
      return;
    }
    if (!capturedAtIso) {
      setValidationError("Enter a valid capture date and time.");
      return;
    }

    setValidationError("");
    void onSubmit({
      status: "OPTED_IN",
      source: trimmedSource,
      purpose: trimmedPurpose,
      evidenceRef: trimmedRef || null,
      evidenceDescription: trimmedDesc || null,
      capturedAt: capturedAtIso,
    });
  };

  const displayError = validationError || serverError;

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose()}
      title="Record opt-in consent with evidence"
      wide
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-ink-600">
          Recording <span className="font-semibold">Opted in</span> for{" "}
          <span className="font-semibold">{customerLabel}</span>
          {channel ? (
            <>
              {" "}
              on <span className="font-semibold">{CONSENT_CHANNEL_LABEL[channel]}</span>
            </>
          ) : null}{" "}
          requires verifiable customer consent evidence. This action is logged in the immutable
          consent audit trail.
        </p>

        {displayError && <ErrorAlert message={displayError} />}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
            Evidence source *
            <select
              required
              className="input"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              {OPT_IN_SOURCES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
            Purpose *
            <input
              required
              list="crm-consent-purposes"
              maxLength={40}
              className="input"
              placeholder="e.g. MARKETING_OFFERS"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
            />
            <datalist id="crm-consent-purposes">
              {CONSENT_PURPOSE_OPTIONS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
            Evidence reference
            <input
              maxLength={160}
              className="input"
              placeholder="Form ID, ticket #, email msg ID…"
              value={evidenceRef}
              onChange={(e) => setEvidenceRef(e.target.value)}
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
            Captured at *
            <input
              type="datetime-local"
              required
              className="input"
              value={capturedAtLocal}
              onChange={(e) => setCapturedAtLocal(e.target.value)}
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
          Evidence description (required if no reference)
          <textarea
            maxLength={500}
            className="input min-h-[76px] resize-y"
            placeholder="Describe how and where the guest granted opt-in consent…"
            value={evidenceDescription}
            onChange={(e) => setEvidenceDescription(e.target.value)}
          />
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            className="btn-outline"
            disabled={submitting}
            onClick={onClose}
          >
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Recording…" : "Record Opt-In"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
