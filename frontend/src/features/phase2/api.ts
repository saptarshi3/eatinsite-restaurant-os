import { productRequest } from "@/api/client";
export interface Share {id:string;payerLabel:string;amountPaise:number;taxPaise:number;paidPaise:number;reservedPaise:number;itemIds:string[]}
export interface Checkout {paymentId:string;gatewayOrderId:string;provider:string;publicKey:string;amountPaise:number;currency:string}
export interface Shift {id:string;waiter_id:string;full_name:string;started_at:string;ended_at:string|null}
export interface Report {kind:string;timezone:string;from:string;to:string;rows:Record<string,string|number|null>[];limit:number;offset:number}
export const send=<T,>(path:string,body:unknown,guest?:string,method="POST",key?:string)=>productRequest<T>(path,{method,body:JSON.stringify(body),headers:key?{"Idempotency-Key":key}:undefined},guest);
export const get=<T,>(path:string,guest?:string)=>productRequest<T>(path,{},guest);
export const money=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
