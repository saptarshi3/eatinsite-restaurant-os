export function batchBillIds(ids: readonly string[]): string[][] {
  const unique = [...new Set(ids)];
  return Array.from({ length: Math.ceil(unique.length / 100) }, (_, index) => unique.slice(index * 100, (index + 1) * 100));
}

export function kitchenQueue<T extends { status?: string }>(orders: readonly T[]): T[] {
  return orders.filter(order => !['SERVED', 'CANCELLED'].includes(order.status ?? '')).slice(0, 200);
}

export function shareWorkflowActive(status?: string): boolean {
  return status === 'OPEN' || status === 'PAYMENT_REQUESTED';
}
