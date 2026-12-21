/**
 * Live guest ordering adapters mapping backend Redis cart, authoritative integer-paise quotes,
 * orders, bills, and service requests into the QR UI's typed models.
 *
 * Validates wire payloads with Zod and preserves exact `expectedUnitPricePaise`,
 * `expectedTaxRateBp`, and `expectedPricesIncludeTax` fields on order submission so silent tax or
 * price changes between quotation and placement are rejected by the backend.
 */
import { z } from 'zod';
import type { components } from '@/api/schema';
import { apiRequest, ApiError } from './client';
import { mapMenu } from './liveContract';
import { useCartStore } from '../store/cartStore';
import type { CartResponse, OrderBatch, OrderQuoteResponse, BillResponse, ServiceRequest } from '../types/api';

const paise=z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const line=z.object({menuItemId:z.string(),qty:z.number().int().min(1).max(50),notes:z.string().max(200).nullish().transform(v=>v??undefined),expectedUnitPricePaise:paise.nullish().transform(v=>v??undefined),expectedTaxRateBp:z.number().int().nullish().transform(v=>v??undefined),expectedPricesIncludeTax:z.boolean().nullish().transform(v=>v??undefined)});
export type LiveLine=components['schemas']['OrderLine'];
export async function cartLines(signal?:AbortSignal){return z.array(line).max(30).parse(await apiRequest<unknown>('/api/session/cart',{signal}));}
export async function liveCart(signal?:AbortSignal):Promise<CartResponse>{
 const pending=useCartStore.getState().pendingSubmission;
 const lines=pending?z.array(line).parse(pending.items):await cartLines(signal);
 const menu=mapMenu(await apiRequest<unknown>('/api/session/menu',{signal}));
 const dishes=menu.categories.flatMap(c=>c.items);
 const items=lines.map(l=>{
  const dish=dishes.find(d=>d.id===l.menuItemId);
  const unit=l.expectedUnitPricePaise??dish?.pricePaise;
  if(unit===undefined)throw new Error('The cart contains an unpriced dish. Remove it and refresh the menu.');
  const total=unit*l.qty;if(!Number.isSafeInteger(total))throw new Error('Cart amount is too large.');
  return {id:l.menuItemId,menuItemId:l.menuItemId,name:dish?.name??'Unavailable dish',quantity:l.qty,notes:l.notes,unitPrice:unit/100,lineTotal:total/100,imageUrl:dish?.imageUrl,dietary:dish?.dietary,available:dish?.available??false,soldOut:dish?.soldOut??true,originalPrice:dish?.pricePaise!==unit?unit/100:undefined};
 });
 const subtotalPaise=lines.reduce((sum,l)=>sum+(l.expectedUnitPricePaise??dishes.find(d=>d.id===l.menuItemId)?.pricePaise??0)*l.qty,0);
 if(!Number.isSafeInteger(subtotalPaise))throw new Error('Cart amount is too large.');
 return {items,itemCount:lines.reduce((sum,l)=>sum+l.qty,0),subtotal:subtotalPaise/100};
}
export async function writeLiveCart(id:string,qty:number,notes?:string,add=false){
 if(useCartStore.getState().pendingSubmission)throw new Error('An order is awaiting confirmation. Retry it from Review order before changing the cart.');
 const lines=await cartLines();
 const existing=lines.find(l=>l.menuItemId===id);
 const menu=mapMenu(await apiRequest<unknown>('/api/session/menu'));
 const dish=menu.categories.flatMap(c=>c.items).find(d=>d.id===id);
 if(!dish || !dish.available)throw new ApiError({status:409,code:'ITEM_UNAVAILABLE',message:'This dish is unavailable. Refresh the menu.',retryable:false});
 const nextQty=(add?(existing?.qty??0):0)+qty;
 if(nextQty>50)throw new ApiError({status:400,code:'VALIDATION',message:'A dish can have at most 50 portions.',retryable:false});
 await apiRequest<void>(`/api/session/cart/items/${encodeURIComponent(id)}`,{method:'PUT',body:{qty:nextQty,notes:notes??existing?.notes??null,expectedUnitPricePaise:dish.pricePaise}});
 return liveCart();
}
export async function liveQuote():Promise<OrderQuoteResponse>{
 const items=await cartLines();
 const priced=z.object({menuItemId:z.string(),unitPricePaise:paise,taxRateBp:z.number().int(),pricesIncludeTax:z.boolean(),qty:z.number().int(),notes:z.string().nullish()});
 const q=z.object({lines:z.array(priced),subtotalPaise:paise,taxPaise:paise,totalPaise:paise,estimateMinutes:z.number().int(),warnings:z.array(z.string())}).parse(await apiRequest<unknown>('/api/session/orders/quote',{method:'POST',body:{items}}));
 const requestItems=q.lines.map(l=>({menuItemId:l.menuItemId,qty:l.qty,notes:l.notes??undefined,expectedUnitPricePaise:l.unitPricePaise,expectedTaxRateBp:l.taxRateBp,expectedPricesIncludeTax:l.pricesIncludeTax}));
 return {requestItems,subtotal:q.subtotalPaise/100,taxes:[{label:'GST',amount:q.taxPaise/100}],total:q.totalPaise/100,estimatedPrepMinutes:q.estimateMinutes,warnings:q.warnings.map(message=>({code:'ADVISORY',message}))};
}
const orderItem=z.object({id:z.string(),menuItemId:z.string(),name:z.string(),unitPricePaise:paise,qty:z.number().int(),status:z.enum(['PLACED','ACCEPTED','PREPARING','READY','SERVED','CANCELLED']),notes:z.string().nullish()});
const order=z.object({id:z.string(),batchNo:z.number().int(),status:z.enum(['PLACED','ACCEPTED','PREPARING','READY','SERVED','CANCELLED']),placedAt:z.string(),estimatedReadyAt:z.string().nullish(),items:z.array(orderItem)});
export function liveOrder(data:unknown):OrderBatch{
 const o=order.parse(data);let subtotalPaise=0;
 const items=o.items.map(i=>{const total=i.unitPricePaise*i.qty;if(i.status!=='CANCELLED')subtotalPaise+=total;return {id:i.id,menuItemId:i.menuItemId,name:i.name,quantity:i.qty,unitPrice:i.unitPricePaise/100,lineTotal:total/100,status:i.status,notes:i.notes};});
 return {id:o.id,batchNumber:o.batchNo,status:o.status,placedAt:o.placedAt,estimatedReadyAt:o.estimatedReadyAt,items,subtotal:subtotalPaise/100,total:subtotalPaise/100};
}
const totals=z.object({subtotalPaise:paise,taxPaise:paise,serviceChargePaise:paise,discountPaise:paise,advanceAdjustmentPaise:paise,roundOffPaise:z.number().int(),totalPaise:paise,taxes:z.array(z.object({rateBp:z.number().int(),taxPaise:paise,cgstPaise:paise,sgstPaise:paise}))});
export function liveBill(data:unknown):BillResponse{
 const b=z.object({id:z.string(),sessionId:z.string(),tableNumber:z.number().int(),status:z.string(),invoiceNo:z.string().nullish(),createdAt:z.string(),paidPaise:paise,duePaise:paise,totals,receiptUrl:z.string().nullish(),lines:z.array(z.object({id:z.string(),name:z.string(),unitPricePaise:paise,qty:z.number().int()}))}).parse(data);
 return {billId:b.id,sessionId:b.sessionId,tableLabel:String(b.tableNumber),status:b.status,invoiceNo:b.invoiceNo??undefined,generatedAt:b.createdAt,currencyCode:'INR',receiptUrl:b.receiptUrl,items:b.lines.map(l=>({id:l.id,menuItemId:l.id,name:l.name,unitPrice:l.unitPricePaise/100,quantity:l.qty,lineTotal:(l.unitPricePaise*l.qty)/100})),subtotal:b.totals.subtotalPaise/100,taxes:b.totals.taxes.flatMap(t=>[{label:`CGST ${t.rateBp/200}%`,amount:t.cgstPaise/100},{label:`SGST ${t.rateBp/200}%`,amount:t.sgstPaise/100}]),serviceCharge:b.totals.serviceChargePaise/100,discount:b.totals.discountPaise/100,otherCharges:[{label:'Advance adjustment',amount:-b.totals.advanceAdjustmentPaise/100},{label:'Round off',amount:b.totals.roundOffPaise/100}],total:b.totals.totalPaise/100,paidAmount:b.paidPaise/100,balanceDue:b.duePaise/100,paymentMethods:[{id:'online',type:'ONLINE',label:'Online checkout',enabled:b.status==='PAYMENT_REQUESTED'&&b.duePaise>0}]};
}

export function liveServiceRequest(data:unknown):ServiceRequest{
 const r=z.object({id:z.string(),type:z.enum(['CALL_WAITER','BILL']),message:z.string().nullish(),status:z.enum(['OPEN','ESCALATED','ACKNOWLEDGED','RESOLVED']),createdAt:z.string(),acknowledgedAt:z.string().nullish(),resolvedAt:z.string().nullish()}).parse(data);
 return {id:r.id,type:r.type,label:r.type==='CALL_WAITER'?'Call waiter':'Bill request',note:r.message,status:r.status==='OPEN'||r.status==='ESCALATED'?'SENT':r.status,createdAt:r.createdAt,acknowledgedAt:r.acknowledgedAt,resolvedAt:r.resolvedAt};
}
