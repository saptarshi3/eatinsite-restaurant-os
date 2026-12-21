import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { getCart, addCartItem, quoteOrder, placeOrder } from './endpoints';
import { useSessionStore } from '../store/sessionStore';
import { useCartStore } from '../store/cartStore';
import { liveServiceRequest } from './liveOrdering';
const fetchMock=vi.fn();
const reply=(body:unknown)=>new Response(JSON.stringify(body),{headers:{'Content-Type':'application/json'}});
const line={menuItemId:'dish-1',qty:2,notes:'No salt',expectedUnitPricePaise:12345};
const menu=[{id:'cat-1',name:'Mains',active:true,sortOrder:0,items:[{id:'dish-1',categoryId:'cat-1',name:'Soup',pricePaise:12345,taxRateBp:500,vegType:'VEG',spiceLevel:0,available:true}]}];
beforeEach(()=>{vi.stubEnv('VITE_USE_MOCKS','false');vi.stubGlobal('fetch',fetchMock);fetchMock.mockReset();useCartStore.setState({pendingSubmission:null});useSessionStore.setState({token:'test.header.signature',sessionId:'visit-1'});});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
it('maps the real Redis cart without inventing server totals',async()=>{
 fetchMock.mockResolvedValueOnce(reply([line])).mockResolvedValueOnce(reply(menu));
 expect(await getCart()).toMatchObject({itemCount:2,subtotal:246.90,items:[{id:'dish-1',quantity:2,notes:'No salt',unitPrice:123.45}]});
 expect(fetchMock.mock.calls[0][1].headers).toHaveProperty('X-Session-Token','test.header.signature');
});
it('adds to the single dish line using PUT, preserving notes and paise expectations',async()=>{
 fetchMock.mockResolvedValueOnce(reply([line])).mockResolvedValueOnce(reply(menu)).mockResolvedValueOnce(new Response(null,{status:204})).mockResolvedValueOnce(reply([{...line,qty:3}])).mockResolvedValueOnce(reply(menu));
 const cart=await addCartItem({menuItemId:'dish-1',quantity:1});
 expect(cart.itemCount).toBe(3);
 const put=fetchMock.mock.calls.find(c=>c[1].method==='PUT');
 expect(put?.[0]).toContain('/api/session/cart/items/dish-1');
 expect(JSON.parse(put![1].body)).toEqual({qty:3,notes:'No salt',expectedUnitPricePaise:12345});
});
it('quotes actual lines and uses the returned integer-paise amounts',async()=>{
 fetchMock.mockResolvedValueOnce(reply([line])).mockResolvedValueOnce(reply({lines:[{menuItemId:'dish-1',qty:2,notes:'No salt',unitPricePaise:12345,taxRateBp:500,pricesIncludeTax:false}],subtotalPaise:24690,taxPaise:1235,totalPaise:25925,estimateMinutes:12,warnings:[]}));
 expect(await quoteOrder()).toMatchObject({subtotal:246.90,total:259.25,taxes:[{amount:12.35}],requestItems:[{menuItemId:'dish-1',qty:2,expectedUnitPricePaise:12345,expectedTaxRateBp:500,expectedPricesIncludeTax:false}]});
 expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({items:[line]});
});
it('submits the server quote snapshot including tax expectations without rereading a changed shared cart',async()=>{
 const items=[{...line,expectedTaxRateBp:500,expectedPricesIncludeTax:false}];
 fetchMock.mockResolvedValueOnce(reply({id:'order-1',batchNo:1,status:'PLACED',placedAt:'2026-12-21T00:00:00Z',items:[]}));
 await placeOrder({items},'quoted-order-key');
 expect(fetchMock).toHaveBeenCalledTimes(1);expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({items});
});
it('submits persisted cart lines and a distinct idempotency header',async()=>{
 fetchMock.mockResolvedValueOnce(reply([line])).mockResolvedValueOnce(reply({id:'order-1',batchNo:1,status:'PLACED',placedAt:'2026-12-21T00:00:00Z',items:[{id:'item-1',menuItemId:'dish-1',name:'Soup',unitPricePaise:12345,taxRateBp:500,qty:2,status:'PLACED',notes:'No salt'}]}));
 expect(await placeOrder({},'test-order-key')).toMatchObject({id:'order-1',batchNumber:1});
 const request=fetchMock.mock.calls[1][1];
 expect(JSON.parse(request.body)).toEqual({items:[line]});
 expect(request.headers['Idempotency-Key']).toBe('test-order-key');
 expect(request.headers.Authorization).toBeUndefined();
});
it('retries an ambiguous submission with the exact saved request even after the server cart rotates',async()=>{
 fetchMock.mockResolvedValueOnce(reply([line])).mockRejectedValueOnce(new TypeError('Synthetic transport interruption'));
 await expect(placeOrder({},'original-key')).rejects.toThrow();
 expect(useCartStore.getState().pendingSubmission?.items).toEqual([line]);
 fetchMock.mockResolvedValueOnce(reply({id:'order-1',batchNo:1,status:'PLACED',placedAt:'2026-12-21T00:00:00Z',items:[]}));
 await placeOrder({},'unused-new-key');
 expect(fetchMock).toHaveBeenCalledTimes(3);
 expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({items:[line]});
 expect(fetchMock.mock.calls[2][1].headers['Idempotency-Key']).toBe('original-key');
 expect(useCartStore.getState().pendingSubmission).toBeNull();
});
it('clears cart, pending submission and idempotency state together on guest expiry',()=>{
 useCartStore.setState({idempotencyKey:'old-key',pendingSubmission:{key:'old-key',items:[line]},localCart:{items:[],itemCount:2,subtotal:246.90}});
 useSessionStore.getState().clearSession();
 expect(useCartStore.getState()).toMatchObject({idempotencyKey:null,pendingSubmission:null,localCart:{items:[],itemCount:0,subtotal:0}});
});
it.each(['OPEN','ESCALATED'])('shows a persisted %s service request as sent rather than losing it',status=>{
 expect(liveServiceRequest({id:'request-1',type:'CALL_WAITER',message:'Assistance please',status,createdAt:'2026-12-21T00:00:00Z'})).toMatchObject({id:'request-1',status:'SENT',note:'Assistance please',label:'Call waiter'});
});
