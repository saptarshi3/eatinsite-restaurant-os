import { describe, expect, it } from 'vitest';
import { collectedPaise, displayPaymentMethod, activeSessionId, requestTableLabel, waiterAttention, waiterOrderLabel, outstandingBillPaise } from './operationalMetrics';

describe('O.1 operational correctness', () => {
  it('maps known payment methods and makes unknown methods explicit', () => {
    expect(['CASH', 'UPI_QR', 'CARD', 'ONLINE', 'FUTURE'].map(displayPaymentMethod)).toEqual(['Cash', 'UPI', 'Card', 'Online', 'Unknown']);
  });

  it('counts retained successful paise once per payment and excludes ineligible captures', () => {
    const paid = { status: 'SUCCEEDED', amountPaise: 10001 };
    expect(collectedPaise(paid)).toBe(10001);
    expect(collectedPaise({ ...paid, refundedPaise: 2001 })).toBe(8000);
    expect(collectedPaise({ ...paid, status: 'REFUNDED', refundedPaise: 10001 })).toBe(0);
    expect(collectedPaise({ ...paid, status: 'PENDING' })).toBe(0);
    expect(collectedPaise({ ...paid, status: 'FAILED' })).toBe(0);
    expect(collectedPaise({ ...paid, capturedUnallocated: true })).toBe(0);
    expect([paid, { ...paid, amountPaise: 499, refundedPaise: 99 }].reduce((sum, p) => sum + collectedPaise(p), 0)).toBe(10401);
  });

  it('requires a non-closed session and maps table labels without exposing internal IDs', () => {
    expect(activeSessionId({ sessionId: 'active', sessionStatus: 'OCCUPIED' })).toBe('active');
    expect(activeSessionId({ sessionId: 'closed', sessionStatus: 'CLOSED' })).toBeUndefined();
    expect(activeSessionId({ status: 'FREE' })).toBeUndefined();
    expect(requestTableLabel('uuid', [{ id: 'uuid', label: 'T01' }])).toBe('T01');
    expect(requestTableLabel('unknown-uuid', [])).toBe('Table unavailable');
  });

  it('uses outstanding backend balances rather than gross pending invoices', () => {
    expect(outstandingBillPaise([{status:'PENDING',total:210,dueAmount:210},{status:'PENDING',total:315,dueAmount:265},{status:'PAID',total:157.5,dueAmount:0}],true)).toBe(47500);
    expect(outstandingBillPaise([{status:'PENDING',total:315}],false)).toBe(31500);
  });

  it('uses actual order state and counts each attention table only once', () => {
    expect(waiterOrderLabel(['PLACED'])).toBe('Order placed');
    expect(waiterOrderLabel(['ACCEPTED'])).toBe('Order accepted');
    expect(waiterOrderLabel(['PREPARING'])).toBe('Order preparing');
    expect(waiterOrderLabel(['READY'])).toBe('Ready to serve');
    expect(waiterOrderLabel(['SERVED'])).toBe('Served');
    expect(waiterOrderLabel(['FUTURE'])).toBe('Status unavailable');
    expect(waiterAttention('OCCUPIED', ['READY'], true)).toBe(true);
    expect(waiterAttention('OCCUPIED', ['PLACED'], false)).toBe(false);
    expect(waiterAttention('PAYMENT_PENDING', [], false)).toBe(true);
  });
});
