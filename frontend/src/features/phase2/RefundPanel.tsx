import { useState } from "react";
import { api,useAuth,type Schema } from "@/api/client";
import { runLive } from "@/store/useProductStore";
import { get,send,money } from "./api";
import { paise } from "./money";
export function RefundPanel({billId}:{billId:string}){
 const role=useAuth(s=>s.user?.role),[payments,setPayments]=useState<Schema<"BillingPayment">[]>([]),[rows,setRows]=useState<Record<string,unknown>[]>([]),[amount,setAmount]=useState(""),[reason,setReason]=useState("");
 if(!["OWNER","MANAGER"].includes(role??""))return null;
 const load=async()=>{setPayments(await api.payments(billId));setRows(await get<Record<string,unknown>[]>("/api/admin/refunds"));};
 return <details className="card mt-4 p-4"><summary className="font-bold cursor-pointer">Online payment refunds</summary><p className="mt-3 text-sm">Refund captured online funds. This preserves the issued invoice and never reopens the table. Cash/card counter refunds require a separate reconciliation process.</p><button className="btn-outline mt-3" onClick={()=>void runLive(load)}>Load refundable payments</button><input className="input mt-3" aria-label="Refund amount INR" placeholder="Refund amount INR" value={amount} onChange={e=>setAmount(e.target.value)}/><input className="input mt-3" aria-label="Refund reason" placeholder="Written reason" required maxLength={300} value={reason} onChange={e=>setReason(e.target.value)}/>{payments.filter(p=>p.method==="ONLINE"&&(p.status==="SUCCEEDED"||(p as typeof p & {capturedUnallocated?:boolean}).capturedUnallocated)).map(p=><button key={p.id} className="btn-outline mt-3 w-full" disabled={!reason.trim()} onClick={()=>void runLive(async()=>{const value=paise(amount);const signature=p.id+":"+value+":"+reason;const key=keys.get(signature)??crypto.randomUUID();keys.set(signature,key);await send("/api/admin/payments/"+p.id+"/refund",{amountPaise:value,reason},undefined,"POST",key);keys.delete(signature);await load();})}>Refund from online capture {money(p.amountPaise??0)}</button>)}{rows.filter(r=>payments.some(p=>p.id===r.payment_id)).map(r=><p className="mt-3 text-sm" key={String(r.id)}>{String(r.status)} · {money(Number(r.amount_paise))} · {String(r.reason)}</p>)}</details>;
}
const keys=new Map<string,string>();
