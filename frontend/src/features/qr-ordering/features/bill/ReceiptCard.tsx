import { StatusBadge } from '@/features/qr-ordering/components/ui/StatusBadge';
import { cn } from '@/features/qr-ordering/lib/cn';
import { formatCurrency } from '@/features/qr-ordering/lib/currency';
import type { BillResponse, OrderItem, SessionStatus } from '@/features/qr-ordering/types/api';

export interface ReceiptCardProps {
  bill: BillResponse;
  restaurantName: string;
  tableLabel?: string | null;
  sessionStatus: SessionStatus | null;
  currencyLocale?: string | null;
  className?: string;
}

interface GroupedReceiptItem {
  key: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  notes?: string | null;
  modifierSummary?: string;
}

function groupReceiptItems(items: OrderItem[]): GroupedReceiptItem[] {
  const map = new Map<string, GroupedReceiptItem>();

  for (const item of items) {
    const modifiersKey = (item.selectedModifiers ?? [])
      .map((m) => `${m.groupId}:${m.optionId}`)
      .sort()
      .join('|');
    const noteKey = item.notes?.trim() ?? '';
    const key = `${item.menuItemId}::${item.unitPrice}::${modifiersKey}::${noteKey}`;

    const existing = map.get(key);
    if (existing) {
      existing.quantity += item.quantity;
      existing.lineTotal += item.lineTotal;
    } else {
      const modifierSummary = item.selectedModifiers?.length
        ? item.selectedModifiers.map((m) => m.optionName).join(', ')
        : undefined;

      map.set(key, {
        key,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
        notes: item.notes,
        modifierSummary,
      });
    }
  }

  return Array.from(map.values());
}

function formatReceiptTimestamp(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function ReceiptTearDivider() {
  return (
    <div className="relative my-4 flex items-center" aria-hidden="true">
      <div className="-ml-6 h-4 w-4 shrink-0 rounded-full border border-qr-hairline bg-qr-canvas" />
      <div className="mx-1.5 flex-1 border-t border-dashed border-qr-hairline-strong" />
      <div className="-mr-6 h-4 w-4 shrink-0 rounded-full border border-qr-hairline bg-qr-canvas" />
    </div>
  );
}

function SerratedBottomEdge() {
  return (
    <div className="h-2.5 w-full overflow-hidden text-surface" aria-hidden="true">
      <svg viewBox="0 0 360 10" preserveAspectRatio="none" className="h-full w-full fill-current">
        <path d="M0,0 L360,0 L360,10 L351,2 L342,10 L333,2 L324,10 L315,2 L306,10 L297,2 L288,10 L279,2 L270,10 L261,2 L252,10 L243,2 L234,10 L225,2 L216,10 L207,2 L198,10 L189,2 L180,10 L171,2 L162,10 L153,2 L144,10 L135,2 L126,10 L117,2 L108,10 L99,2 L90,10 L81,2 L72,10 L63,2 L54,10 L45,2 L36,10 L27,2 L18,10 L9,2 L0,10 Z" />
      </svg>
    </div>
  );
}

export function ReceiptCard({
  bill,
  restaurantName,
  tableLabel,
  sessionStatus,
  currencyLocale,
  className,
}: ReceiptCardProps) {
  const currencyOptions = {
    currencyCode: bill.currencyCode,
    locale: currencyLocale,
  };
  const resolvedTableLabel = bill.tableLabel ?? tableLabel;
  const groupedItems = groupReceiptItems(bill.items);
  const generatedLabel = formatReceiptTimestamp(bill.generatedAt);
  const hasPartialPaid = typeof bill.paidAmount === 'number' && bill.paidAmount > 0;
  const primaryDisplayAmount = hasPartialPaid ? bill.balanceDue : bill.total;
  const primaryDisplayLabel = hasPartialPaid
    ? 'Balance due'
    : bill.balanceDue > 0
      ? 'Total due'
      : 'Total';

  return (
    <article className={cn('drop-shadow-[0_2px_8px_rgba(20,17,15,0.04)]', className)}>
      <div className="overflow-hidden rounded-t-card border border-b-0 border-qr-hairline bg-qr-surface">
        <div className="px-5 pb-5 pt-5">
          {/* Receipt Header */}
          <header className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-12 font-medium text-qr-ink-muted">Guest check</p>
              {bill.invoiceNo && <p className="text-13 font-semibold">Invoice {bill.invoiceNo}</p>}
              <h2 className="mt-0.5 truncate font-display text-20 font-semibold text-qr-ink-primary">
                {restaurantName}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-12 text-qr-ink-secondary">
                {resolvedTableLabel && <span>{resolvedTableLabel}</span>}
                {resolvedTableLabel && (bill.billId || generatedLabel) && (
                  <span aria-hidden="true">·</span>
                )}
                {bill.billId && <span className="tabular-nums">#{bill.billId}</span>}
                {generatedLabel && (
                  <>
                    {bill.billId && <span aria-hidden="true">·</span>}
                    <span>{generatedLabel}</span>
                  </>
                )}
              </div>
            </div>

            <StatusBadge status={sessionStatus ?? 'PAYMENT_PENDING'} className="shrink-0" />
          </header>

          <ReceiptTearDivider />

          {/* Itemized Ordered Lines */}
          <section aria-label="Ordered items">
            <div className="mb-2 flex items-center justify-between text-12 font-medium text-qr-ink-muted">
              <span>Item</span>
              <span>Amount</span>
            </div>

            <ul className="divide-y divide-qr-hairline">
              {groupedItems.map((item) => (
                <li key={item.key} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <span className="mt-0.5 inline-flex min-w-[26px] shrink-0 items-center justify-center rounded-md bg-qr-surface-2 px-1.5 py-0.5 text-12 font-medium tabular-nums text-qr-ink-primary">
                      {item.quantity}×
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-14 font-medium leading-snug text-qr-ink-primary">
                        {item.name}
                      </p>
                      {item.modifierSummary && (
                        <p className="mt-0.5 text-12 leading-snug text-qr-ink-muted">
                          {item.modifierSummary}
                        </p>
                      )}
                      {item.notes && (
                        <p className="mt-0.5 text-12 italic leading-snug text-qr-ink-muted">
                          Note: {item.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 text-right text-14 font-medium tabular-nums text-qr-ink-primary">
                    {formatCurrency(item.lineTotal, currencyOptions)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <ReceiptTearDivider />

          {/* Charges & Tax Breakdown */}
          <section aria-label="Charges breakdown" className="space-y-2 text-13">
            <div className="flex items-center justify-between text-qr-ink-secondary">
              <span>Subtotal</span>
              <span className="tabular-nums text-qr-ink-primary">
                {formatCurrency(bill.subtotal, currencyOptions)}
              </span>
            </div>

            {bill.taxes.map((tax, index) => (
              <div
                key={`${tax.label}-${index}`}
                className="flex items-center justify-between text-qr-ink-secondary"
              >
                <span>
                  {tax.label}
                  {tax.ratePercent !== undefined && (
                    <span className="ml-1 text-12 text-qr-ink-muted">({tax.ratePercent}%)</span>
                  )}
                </span>
                <span className="tabular-nums text-qr-ink-primary">
                  {formatCurrency(tax.amount, currencyOptions)}
                </span>
              </div>
            ))}

            {bill.serviceCharge !== undefined && bill.serviceCharge > 0 && (
              <div className="flex items-center justify-between text-qr-ink-secondary">
                <span>Service charge</span>
                <span className="tabular-nums text-qr-ink-primary">
                  {formatCurrency(bill.serviceCharge, currencyOptions)}
                </span>
              </div>
            )}

            {bill.otherCharges?.map((charge, index) =>
              charge.amount !== 0 ? (
                <div
                  key={`${charge.label}-${index}`}
                  className="flex items-center justify-between text-qr-ink-secondary"
                >
                  <span>
                    {charge.label}
                    {charge.ratePercent !== undefined && (
                      <span className="ml-1 text-12 text-qr-ink-muted">({charge.ratePercent}%)</span>
                    )}
                  </span>
                  <span className="tabular-nums text-qr-ink-primary">
                    {formatCurrency(charge.amount, currencyOptions)}
                  </span>
                </div>
              ) : null,
            )}

            {bill.discount !== undefined && bill.discount > 0 && (
              <div className="flex items-center justify-between text-qr-semantic-success">
                <span>Discount</span>
                <span className="tabular-nums font-medium">
                  -{formatCurrency(bill.discount, currencyOptions)}
                </span>
              </div>
            )}

            {bill.tipAmount !== undefined && bill.tipAmount > 0 && (
              <div className="flex items-center justify-between text-qr-ink-secondary">
                <span>Tip</span>
                <span className="tabular-nums text-qr-ink-primary">
                  {formatCurrency(bill.tipAmount, currencyOptions)}
                </span>
              </div>
            )}

            {hasPartialPaid && (
              <>
                <div className="my-1.5 border-t border-qr-hairline" />
                <div className="flex items-center justify-between text-qr-ink-secondary">
                  <span>Bill total</span>
                  <span className="tabular-nums font-medium text-qr-ink-primary">
                    {formatCurrency(bill.total, currencyOptions)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-qr-semantic-success">
                  <span>Paid</span>
                  <span className="tabular-nums font-medium">
                    -{formatCurrency(bill.paidAmount ?? 0, currencyOptions)}
                  </span>
                </div>
              </>
            )}
          </section>

          <div className="my-4 border-t border-dashed border-qr-hairline-strong" />

          {/* Grand Total / Balance Due */}
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="text-13 font-semibold text-qr-ink-primary">
                {primaryDisplayLabel}
              </p>
              {bill.balanceDue > 0 && (
                <p className="mt-0.5 text-12 text-qr-ink-muted">Inclusive of all applicable taxes</p>
              )}
            </div>
            <p className="font-display text-28 font-semibold leading-none tabular-nums text-qr-ink-primary">
              {formatCurrency(primaryDisplayAmount, currencyOptions)}
            </p>
          </div>
        </div>
      </div>

      <SerratedBottomEdge />
    </article>
  );
}
