import { beforeEach, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
vi.mock('@/features/qr-ordering/components/ui/Sheet',()=>({Sheet:({open,children,title}:{open:boolean;children:React.ReactNode;title:string})=>open?<section aria-label={title}>{children}</section>:null}));
vi.mock('@/features/qr-ordering/store/sessionStore',async original=>{
 const real=await original<typeof import('../../store/sessionStore')>();
 return {...real,useSessionStore:Object.assign((selector:(s:ReturnType<typeof real.useSessionStore.getState>)=>unknown)=>selector(real.useSessionStore.getState()),real.useSessionStore)};
});
import { CallWaiterSheet } from './CallWaiterSheet';
import { useSessionStore } from '../../store/sessionStore';
let client:QueryClient;
beforeEach(()=>{
 useSessionStore.setState({token:'test.header.signature',sessionId:'visit-1',tableLabel:'42'});
 client=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:Infinity}}});
 client.setQueryData(['service-requests'],[]);
 client.setQueryData(['session'],{serviceCategories:[{type:'CALL_WAITER',label:'Call waiter'}]});
});
function render(){return renderToStaticMarkup(<QueryClientProvider client={client}><CallWaiterSheet open onOpenChange={()=>{}}/></QueryClientProvider>);}
it('offers only the real backend category and a 200-character note',()=>{const html=render();expect(html).toContain('Call waiter');expect(html).toContain('maxLength="200"');expect(html).toContain('Send request');expect(html).not.toContain('Issue with order');});
it('displays a persisted pending request and blocks another submission',()=>{
 client.setQueryData(['service-requests'],[{id:'request-1',type:'CALL_WAITER',label:'Call waiter',note:'Assistance please',status:'SENT',createdAt:'2026-12-21T00:00:00Z'}]);
 const html=render();expect(html).toContain('Active Request');expect(html).toContain('Assistance please');expect(html).not.toContain('Send request');
});
