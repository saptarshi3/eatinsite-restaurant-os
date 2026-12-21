import { describe, expect, it } from 'vitest';
import { batchBillIds, kitchenQueue, shareWorkflowActive } from './staffRefresh';

describe('O.1 staff refresh boundaries', () => {
  it('uses bounded, unique bill ID batches and skips empty data', () => {
    expect(batchBillIds([])).toEqual([]);
    expect(batchBillIds(['one', 'one', 'two'])).toEqual([['one', 'two']]);
    const batches = batchBillIds(Array.from({length: 203}, (_, i) => String(i)));
    expect(batches.map(batch => batch.length)).toEqual([100, 100, 3]);
  });
  it('uses the shared order list and excludes completed rows', () => {
    expect(kitchenQueue([{ status: 'PLACED' }, { status: 'SERVED' }, { status: 'CANCELLED' }, { status: 'READY' }])).toEqual([{ status: 'PLACED' }, { status: 'READY' }]);
    expect(kitchenQueue(Array.from({length: 205}, () => ({status: 'PLACED'})))).toHaveLength(200);
  });
  it('refreshes in-progress payment workflows only', () => {
    expect(['OPEN', 'PAYMENT_REQUESTED', 'PAID', 'VOID', 'WRITTEN_OFF', undefined].map(shareWorkflowActive)).toEqual([true, true, false, false, false, false]);
  });
});
