import type { PaymentMethod } from '@/types';

export function displayPaymentMethod(method?: string): PaymentMethod {
  const names: Record<string, PaymentMethod> = { CASH: 'Cash', UPI_QR: 'UPI', CARD: 'Card', ONLINE: 'Online' };
  return names[method ?? ''] ?? 'Unknown';
}

export function collectedPaise(payment: { status?: string; amountPaise?: number; refundedPaise?: number; capturedUnallocated?: boolean }): number {
  if (payment.capturedUnallocated || !['SUCCEEDED', 'REFUNDED'].includes(payment.status ?? '')) return 0;
  if (payment.status === 'REFUNDED' && payment.refundedPaise == null) return 0;
  return Math.max(0, (payment.amountPaise ?? 0) - (payment.refundedPaise ?? 0));
}

export function outstandingBillPaise(bills: readonly {status:string; total:number; dueAmount?:number}[], live: boolean): number | null {
  const pending=bills.filter(bill=>bill.status==='PENDING');
  if(live && pending.some(bill=>bill.dueAmount==null || !Number.isFinite(bill.dueAmount)))return null;
  return pending.reduce((total,bill)=>total+Math.round((live ? bill.dueAmount! : bill.total)*100),0);
}

export function activeSessionId(table?: { sessionId?: string; sessionStatus?: string; status?: string; outOfService?: boolean }): string | undefined {
  if (!table?.sessionId || table.outOfService || ['CLOSED', 'FREE', 'OUT_OF_SERVICE'].includes(table.sessionStatus ?? table.status ?? '')) return undefined;
  return table.sessionId;
}

export function requestTableLabel(id: string, tables: readonly { id: string; label?: string }[]): string {
  return tables.find(table => table.id === id)?.label ?? 'Table unavailable';
}

export function waiterOrderLabel(statuses: readonly string[]): string {
  const states = statuses.filter(status => status !== 'CANCELLED');
  if (!states.length) return 'Browsing menu';
  if (states.includes('READY')) return 'Ready to serve';
  if (states.includes('PREPARING')) return 'Order preparing';
  if (states.includes('ACCEPTED')) return 'Order accepted';
  if (states.includes('PLACED') || states.includes('NEW')) return 'Order placed';
  if (states.every(status => status === 'SERVED')) return 'Served';
  return 'Status unavailable';
}

export function waiterAttention(tableStatus: string, orderStatuses: readonly string[], openRequest: boolean): boolean {
  return openRequest || orderStatuses.includes('READY') || ['PAYMENT_PENDING', 'NEEDS_CLEANING'].includes(tableStatus);
}
