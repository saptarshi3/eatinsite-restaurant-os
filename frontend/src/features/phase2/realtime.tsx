/**
 * Shared STOMP-over-WebSocket hook and connection status context for staff (and optional guest)
 * live workspaces.
 *
 * Subscribes only to server-authorized topics for the user's role and restaurant, treats pushed
 * events as minimal invalidation signals (`onChange` refetches REST truth), and falls back to
 * polling status when heartbeats or STOMP frames fail.
 */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Client, ReconnectionTimeMode } from "@stomp/stompjs";
import { useAuth, staffHeaders } from "@/api/client";
export const LiveConnectionContext=createContext<RealtimeStatus>("connecting");
export function StaffConnectionState(){return <ConnectionState status={useContext(LiveConnectionContext)}/>;}
export type RealtimeStatus = "connecting" | "live" | "reconnecting" | "polling";
export function useRealtime(options:{ enabled?:boolean; guest?:string; sessionId?:string; restaurantId?:string; onChange:()=>void }) {
 const auth=useAuth();const callback=useRef(options.onChange);callback.current=options.onChange;const [status,setStatus]=useState<RealtimeStatus>("connecting");
 useEffect(()=>{
  if(options.enabled===false)return;
  const user=useAuth.getState().user;const guest=options.guest;const rid=options.restaurantId??user?.restaurantId;
  if(!rid || (!guest && (auth.mode!=="live" || !user)))return;
  let active=true;const refetch=()=>callback.current();
  const client=new Client({brokerURL:(location.protocol==="https:"?"wss://":"ws://")+location.host+"/ws",reconnectDelay:1000,maxReconnectDelay:30000,reconnectTimeMode:ReconnectionTimeMode.EXPONENTIAL,heartbeatIncoming:10000,heartbeatOutgoing:10000,connectionTimeout:8000,discardWebsocketOnCommFailure:true,
   beforeConnect:async()=>{client.connectHeaders=guest?{"X-Session-Token":guest}:await staffHeaders();},
   onConnect:()=>{if(!active)return;setStatus("live");const topics=guest?["/topic/session."+options.sessionId,"/topic/restaurant."+rid+".menu"]:user?.role==="KITCHEN"?["/topic/restaurant."+rid+".orders"]:["/topic/restaurant."+rid+".tables","/topic/restaurant."+rid+".orders","/topic/restaurant."+rid+".menu","/topic/waiter."+user?.userId,...(["OWNER","MANAGER"].includes(user?.role??"")?["/topic/restaurant."+rid+".admin","/topic/restaurant."+rid+".alerts"]:[])];topics.forEach(topic=>client.subscribe(topic,()=>{refetch();if(topic.startsWith("/topic/waiter.") && localStorage.getItem("restaurant-alerts")==="enabled")notifyWaiter();}));refetch();},
   onWebSocketClose:()=>{if(active)setStatus("reconnecting");},onStompError:()=>{if(active)setStatus("polling");},onHeartbeatLost:()=>{if(active)setStatus("polling");}
  });client.activate();const timeout=setTimeout(()=>{if(active && !client.connected)setStatus("polling");},30000);
  // Refreshing a staff JWT renews CONNECT authentication; every reconnect refetches truth.
  const renewal=guest?undefined:setInterval(()=>{void (async()=>{await client.deactivate();if(active)client.activate();})().catch(()=>setStatus("polling"));},12*60*1000);
  return()=>{active=false;clearTimeout(timeout);clearInterval(renewal);void client.deactivate();};
 },[options.enabled,auth.user?.userId,auth.mode,options.guest,options.sessionId,options.restaurantId]);
 return status;
}
export function ConnectionState({status}:{status:RealtimeStatus}){return <p className="my-3 text-xs text-ink-500" role="status">{status==="live"?"Live updates connected":status==="connecting"?"Connecting live updates…":status==="reconnecting"?"Reconnecting… polling remains active":"Live connection unavailable · polling fallback"}</p>;}

function notifyWaiter(){navigator.vibrate?.([100,50,100]);try{const audio=new AudioContext();const oscillator=audio.createOscillator();const gain=audio.createGain();gain.gain.value=0.03;oscillator.frequency.value=660;oscillator.connect(gain);gain.connect(audio.destination);oscillator.start();oscillator.stop(audio.currentTime+0.15);oscillator.onended=()=>void audio.close();}catch{/* Browser gesture rules may require enabling alerts again. */}}
