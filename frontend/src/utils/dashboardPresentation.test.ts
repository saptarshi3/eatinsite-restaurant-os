import { describe, expect, it } from 'vitest';
import { tableFloor } from './format';
import { staffLifecycle, dashboardPaymentBuckets } from './dashboardPresentation';

describe('O.1 dashboard presentation', () => {
  it('preserves canonical sections and explicitly unassigned sections', () => {
    expect(tableFloor({ id: 'uuid', label: 'T42', section: 'Patio' })).toBe('Patio');
    expect(tableFloor({ id: 'uuid', label: 'T42', section: null })).toBe('Unassigned');
  });
  it('keeps invited staff distinct from applicants and roster', () => {
    const staff = [{status:'INVITED', id:'1'}, {status:'ACTIVE', id:'2'}, {status:'PENDING', id:'3'}, {status:'SUSPENDED', id:'4'}];
    expect(staffLifecycle(staff)).toEqual({invited:[staff[0]],pending:[staff[2]],roster:[staff[1],staff[3]]});
  });
  it('consolidates raw payment methods only after receiving authoritative paise totals', () => {
    expect(dashboardPaymentBuckets([{method:'UPI_QR',count:2,collectedPaise:1505},{method:'CASH',count:1,collectedPaise:315},{method:'OTHER',count:1,collectedPaise:0}])).toEqual([{method:'UPI',count:2,amount:15.05},{method:'Cash',count:1,amount:3.15}]);
  });
});
