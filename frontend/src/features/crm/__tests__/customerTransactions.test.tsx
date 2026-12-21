import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CustomerTransactions, transactionMetrics } from '../CustomerTransactions';

describe('CRM.2 transaction presentation',()=>{
  it('keeps distinct transaction counts and financial grains separate',()=>{
    const metrics=transactionMetrics({visits:1,orders:2,bills:1,billValuePaise:50000,grossCapturedPaise:50000,refundedPaise:10000,retainedPaise:40000,outstandingPaise:0});
    expect(metrics).toContainEqual(['Visits',1,false]);
    expect(metrics).toContainEqual(['Orders',2,false]);
    expect(metrics).toContainEqual(['Bills',1,false]);
    expect(metrics).toContainEqual(['Bill face value',50000,true]);
    expect(metrics).toContainEqual(['Retained collection',40000,true]);
    expect(metrics).toContainEqual(['Outstanding',0,true]);
  });
  it('starts with loading and explicit opt-in rather than fabricated history',()=>{
    const html=renderToStaticMarkup(<CustomerTransactions customerId="synthetic" onUpdated={()=>undefined}/>);
    expect(html).toContain('Loading attributed transactions');
    expect(html).toContain('The customer agrees');
    expect(html).toContain('Send verification code');
    expect(html).not.toContain('No attributed visits');
  });
});
