import { displayPaymentMethod } from './operationalMetrics';
import type { PaymentMethod } from '@/types';

export function staffLifecycle<T extends { status: string }>(staff: readonly T[]) {
  return {
    invited: staff.filter(user => user.status === 'INVITED'),
    pending: staff.filter(user => user.status === 'PENDING'),
    roster: staff.filter(user => user.status === 'ACTIVE' || user.status === 'SUSPENDED'),
  };
}

export function dashboardPaymentBuckets(rows: readonly { method: string; count: number; collectedPaise: number }[]) {
  const grouped = new Map<PaymentMethod, { method: PaymentMethod; count: number; paise: number }>();
  for (const row of rows) {
    const method = displayPaymentMethod(row.method);
    const value = grouped.get(method) ?? { method, count: 0, paise: 0 };
    value.count += row.count;
    value.paise += row.collectedPaise;
    grouped.set(method, value);
  }
  return [...grouped.values()].filter(value => value.paise > 0).map(({ method, count, paise }) => ({method, count, amount: paise / 100}));
}
