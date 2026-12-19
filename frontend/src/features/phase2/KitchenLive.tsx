import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type Schema } from "@/api/client";
import { get,send,money } from "./api";
import { useRealtime, ConnectionState } from "./realtime";
import { LiveStatus } from "@/components/common/LiveSession";
export default function KitchenLive(){
 const [orders,setOrders]=useState<Schema<"Order">[]>([]),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const load=async()=>{try{setOrders(await get<Schema<"Order">[]>("/api/kitchen/orders"));setError("");}catch(e){setError((e as Error).message);}};
 const connection=useRealtime({onChange:()=>void load()});
 useEffect(()=>{void load();const timer=setInterval(()=>{if(!document.hidden)void load();},10000);return()=>clearInterval(timer);},[]);
 const transition=async(id:string,status:string)=>{setBusy(true);try{await send("/api/kitchen/items/"+id+"/status",{status},"","PATCH");await load();}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 return <main className="min-h-screen bg-cream-50 p-5"><div className="mx-auto max-w-7xl"><Link className="text-brand-700" to="/owner/dashboard">Restaurant workspace</Link><h1 className="mt-4 text-3xl font-bold">Kitchen display</h1><LiveStatus/><ConnectionState status={connection}/>{error&&<p role="alert" className="text-coral-700">{error}</p>}{orders.length===0&&!error&&<p className="card p-6">No active kitchen orders.</p>}<div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{orders.map(order=><article className="card p-5" key={order.id}><h2 className="text-xl font-bold">Table {order.tableNumber} · Batch {order.batchNo}</h2><p className="mt-2 text-sm">{order.status} · Ready estimate {order.estimatedReadyAt?new Date(order.estimatedReadyAt).toLocaleTimeString():"Pending"}</p>{(order.items??[]).map(item=>{const next=({PLACED:"ACCEPTED",ACCEPTED:"PREPARING",PREPARING:"READY",READY:"SERVED"} as Record<string,string>)[item.status??""];return <div className="mt-4 border-t border-line pt-3" key={item.id}><strong>{item.qty} × {item.name}</strong><p className="text-sm">{item.notes}</p><p className="text-xs">{item.status} · {money((item.unitPricePaise??0)*(item.qty??0))}</p>{next&&<button className="btn-primary btn-sm mt-2" disabled={busy} onClick={()=>void transition(item.id!,next)}>Mark {next.toLowerCase()}</button>}{["PLACED","ACCEPTED"].includes(item.status??"")&&<button className="btn-outline btn-sm mt-2 ml-2" disabled={busy} onClick={()=>{const reason=window.prompt("Cancellation reason");if(reason)void (async()=>{try{await send("/api/order-items/"+item.id+"/cancel",{reason},undefined,"PATCH");await load();}catch(e){setError((e as Error).message);}})();}}>Cancel item</button>}</div>;})}</article>)}</div></div></main>;
}
