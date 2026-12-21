/**
 * CRM.2 customer transaction history and attribution verification panel rendered on
 * `/owner/customers/:id`.
 *
 * Displays reconciled visit-level financial metrics (distinct visits, orders, bills, gross
 * captured, refunds, retained collection, and outstanding balance in integer paise), paginated
 * order/attribution histories, and the explicit opt-in OTP verification flow for session attribution.
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { productRequest, useAuth, type Schema } from '@/api/client';
import { formatPaise, formatDateTime } from './format';
import { ErrorAlert, LoadingPanel } from './components/CrmUi';

type Visits = Schema<'Visits'>;
type Summary = Schema<'Summary'>;
type Session = Schema<'SessionOption'>;
type History = Schema<'AttributionEvent'>;
type Order = Schema<'OrderEntry'>;

export function transactionMetrics(summary: Summary): Array<[string,number|undefined,boolean]> {
  return [
    ['Visits',summary.visits,false],['Orders',summary.orders,false],['Bills',summary.bills,false],
    ['Bill face value',summary.billValuePaise,true],['Gross captured',summary.grossCapturedPaise,true],
    ['Successful refunds',summary.refundedPaise,true],['Retained collection',summary.retainedPaise,true],['Outstanding',summary.outstandingPaise,true],
  ];
}

export function CustomerTransactions({ customerId, onUpdated }: {customerId:string; onUpdated:()=>void}) {
  const role = useAuth(state=>state.user?.role);
  const [visits,setVisits]=useState<Visits|null>(null);
  const [summary,setSummary]=useState<Summary|null>(null);
  const [sessions,setSessions]=useState<Session[]>([]);
  const [history,setHistory]=useState<History[]>([]);
  const [orders,setOrders]=useState<Order[]>([]);
  const [offset,setOffset]=useState(0);
  const [sessionOffset,setSessionOffset]=useState(0);
  const [selected,setSelected]=useState('');
  const [reason,setReason]=useState('');
  const [optIn,setOptIn]=useState(false);
  const [challenge,setChallenge]=useState<string|null>(null);
  const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const current=sessions.find(session=>session.sessionId===selected);
  const base=`/api/admin/crm/customers/${encodeURIComponent(customerId)}`;
  const load=useCallback(async()=>{
    setLoading(true);setError('');
    try {
      const [v,s,h,o,options]=await Promise.all([
        productRequest<Visits>(`${base}/transactions?limit=25&offset=${offset}`),
        productRequest<Summary>(`${base}/transaction-summary`),
        productRequest<History[]>(`${base}/attribution-history?limit=25&offset=${offset}`),
        productRequest<Order[]>(`${base}/orders?limit=25&offset=${offset}`),
        productRequest<Session[]>(`/api/admin/crm/attribution-sessions?limit=25&offset=${sessionOffset}`),
      ]);
      setVisits(v);setSummary(s);setHistory(h);setOrders(o);setSessions(options);
    } catch(e) {setError((e as Error).message||'Customer transactions unavailable');}
    finally {setLoading(false);}
  },[base,offset,sessionOffset]);
  useEffect(()=>{void load();},[load]);
  useEffect(()=>{setChallenge(null);setCode('');setMessage('');},[selected,customerId]);
  async function submit(event:FormEvent) {
    event.preventDefault();
    if(!current?.sessionId || busy)return;
    setBusy(true);setError('');setMessage('');
    const path=`/api/admin/crm/sessions/${encodeURIComponent(current.sessionId)}/verification`;
    try {
      if(!challenge) {
        const body:Schema<'CrmVerificationSend'>={customerId,optIn};
        const sent=await productRequest<Schema<'CrmVerificationSent'>>(path,{method:'POST',body:JSON.stringify(body)});
        if(!sent.challengeId)throw new Error('Verification challenge unavailable');
        setChallenge(sent.challengeId);setMessage('Ask the customer for the code delivered to their phone. It expires in five minutes.');
      } else {
        const body:Schema<'CrmVerificationComplete'>={customerId,challengeId:challenge,code,expectedVersion:current.version??-1,reason:reason.trim()||undefined};
        await productRequest<Record<string,number>>(`${path}/complete`,{method:'POST',body:JSON.stringify(body)});
        setChallenge(null);setCode('');setMessage('Customer verified and visit attribution saved.');
        await load();onUpdated();
      }
    } catch(e) {
      setError(`${(e as Error).message||'Attribution failed'}. Refresh the visit if its attribution changed. A consumed or expired code requires a new request.`);
    } finally {setBusy(false);}
  }
  const requiresReason=Boolean(current?.finalized || (current?.customerId && current.customerId!==customerId));
  const denied=Boolean(current?.finalized && role!=='OWNER');
  const metrics=summary?transactionMetrics(summary):[];
  return <section className="card space-y-4 p-4" aria-label="Attributed transactions">
    <h2 className="text-lg font-semibold">Attributed visits and transactions</h2>
    <p className="text-xs text-ink-500">One primary customer identifies a dining visit. Legacy loyalty links are preserved. The legacy CRM cards retain their paid-bill definitions.</p>
    {error&&<ErrorAlert message={error} onRetry={()=>void load()}/>}
    {message&&<p role="status" className="text-sm text-brand-700">{message}</p>}
    {loading&&<LoadingPanel label="Loading attributed transactions…"/>}
    {!loading&&!error&&summary&&<>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{metrics.map(([label,value,money])=><div key={label} className="min-w-0 rounded-lg border border-line p-3"><p className="text-xs text-ink-500">{label}</p><p className="break-words font-semibold">{value==null?'Unavailable':money?formatPaise(value):value}</p></div>)}</div>
      <p className="text-xs text-ink-500">Average bill face value {summary.averageBillValuePaise==null?'Unavailable':formatPaise(summary.averageBillValuePaise)} · denominator is distinct bills. First visit {formatDateTime(summary.firstVisitAt)} · Latest {formatDateTime(summary.lastVisitAt)}.</p>
      <div className="space-y-2">{!visits?.items?.length&&<p className="text-sm">No attributed visits in this page.</p>}{visits?.items?.map(v=><article key={v.sessionId} className="rounded-lg border border-line p-3 text-sm"><p className="font-medium">Table {v.tableNumber} · {formatDateTime(v.startedAt)} · {v.sessionStatus}</p><p>{v.attributionSource==='LEGACY_LOYALTY'?'Legacy loyalty attribution':'Verified CRM attribution'} · {v.orders} orders · {v.billStatus??'No bill'}</p><p>Bill {formatPaise(v.billValuePaise)} · Retained {formatPaise(v.retainedPaise)} · Outstanding {formatPaise(v.outstandingPaise)}</p></article>)}</div>
      <h3 className="font-medium">Order history</h3>
      {!orders.length&&<p className="text-sm">No attributed orders in this page.</p>}
      {orders.map(o=><p key={o.id} className="text-sm">Batch {o.batchNo} · {o.status} · {formatDateTime(o.placedAt)}</p>)}
      <h3 className="font-medium">Attribution timeline and corrections</h3>
      {!history.length&&<p className="text-sm">No explicit attribution events in this page.</p>}
      {history.map(h=><article key={h.id} className="border-l-2 border-brand-200 pl-3 text-sm"><p>{formatDateTime(h.createdAt)} · {h.previousCustomerId?'Attribution corrected':'Customer attributed'} · Version {h.version}</p><p>{h.reason??'Initial verified attribution'}</p></article>)}
      <div className="flex gap-2"><button className="btn-outline" disabled={offset===0} onClick={()=>setOffset(Math.max(0,offset-25))}>Previous history</button><button className="btn-outline" disabled={(visits?.items?.length??0)<25&&orders.length<25&&history.length<25} onClick={()=>setOffset(offset+25)}>Next history</button></div>
    </>}
    <form onSubmit={event=>void submit(event)} className="space-y-3 border-t border-line pt-4">
      <h3 className="font-medium">Verify customer and attribute visit</h3>
      <label className="block text-sm">Dining visit<select className="input mt-1 w-full" value={selected} onChange={e=>setSelected(e.target.value)} disabled={busy}><option value="">Select a visit</option>{sessions.map(s=><option key={s.sessionId} value={s.sessionId} disabled={s.finalized&&role!=='OWNER'}>Table {s.tableNumber} · {formatDateTime(s.startedAt)} · {s.status}{s.customerId?' · attributed':''}</option>)}</select></label>
      <div className="flex gap-2"><button type="button" className="btn-outline" disabled={sessionOffset===0||busy} onClick={()=>{setSelected('');setSessionOffset(Math.max(0,sessionOffset-25));}}>Newer visits</button><button type="button" className="btn-outline" disabled={sessions.length<25||busy} onClick={()=>{setSelected('');setSessionOffset(sessionOffset+25);}}>Older visits</button></div>
      {current?.customerId&&<p className="text-xs">This visit already has a primary customer. Saving a replacement records an immutable correction.</p>}
      {denied&&<p role="alert">Finalized visits require owner authorization.</p>}
      <label className="block text-sm">{requiresReason?'Correction reason (required)':'Reason (optional)'}<textarea className="input mt-1 w-full" value={reason} maxLength={500} required={requiresReason} onChange={e=>setReason(e.target.value)} disabled={busy}/></label>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={optIn} onChange={e=>setOptIn(e.target.checked)} required disabled={busy}/>The customer agrees to receive a verification code for this visit.</label>
      {challenge&&<label className="block text-sm">Six-digit code<input className="input mt-1 w-full" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value)} disabled={busy}/></label>}
      <div className="flex flex-wrap gap-2"><button type="submit" className="btn-primary" disabled={busy||loading||!current||denied||!optIn}>{busy?'Working…':challenge?'Verify and save attribution':'Send verification code'}</button>{challenge&&<button type="button" className="btn-outline" disabled={busy} onClick={()=>{setChallenge(null);setCode('');}}>Request a new code</button>}</div>
      <p className="text-xs text-ink-500">Verification grants phone ownership for this attribution. Loyalty enrollment and marketing consent use their existing separate actions.</p>
    </form>
  </section>;
}
