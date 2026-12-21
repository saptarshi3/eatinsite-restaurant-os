import { beforeEach, expect, it, vi } from 'vitest';
const {clients}=vi.hoisted(()=>({clients:[] as any[]}));
vi.mock('@stomp/stompjs',()=>({Client:class{
 active=false;options:any;destinations:string[]=[];callbacks:Record<string,(m:any)=>void>={};
 constructor(options:any){this.options=options;clients.push(this);}
 activate(){this.active=true;this.options.onConnect();}
 deactivate(){this.active=false;return Promise.resolve();}
 subscribe(destination:string,callback:(m:any)=>void){this.destinations.push(destination);this.callbacks[destination]=callback;return {unsubscribe:vi.fn()};}
}}));
vi.mock('sockjs-client',()=>({default:vi.fn()}));
import { wsManager } from './wsManager';
import { useSessionStore } from '../store/sessionStore';
const invalidate=vi.fn();
beforeEach(()=>{vi.stubEnv('VITE_USE_MOCKS','false');wsManager.disconnect();clients.length=0;invalidate.mockClear();wsManager.setQueryClient({invalidateQueries:invalidate} as any);useSessionStore.setState({sessionId:'visit-1',restaurantId:'tenant-1',token:'test.header.signature'});});
it('uses guest-only STOMP headers and the two server-authorized guest destinations',()=>{
 wsManager.connect('visit-1','test.header.signature');
 expect(clients).toHaveLength(1);expect(clients[0].options.connectHeaders).toEqual({'X-Session-Token':'test.header.signature'});
 expect(clients[0].destinations).toEqual(['/topic/session.visit-1','/topic/restaurant.tenant-1.menu']);
 wsManager.connect('visit-1','test.header.signature');expect(clients).toHaveLength(1);
});
it('re-fetches authoritative orders and payment status for minimal backend event payloads',()=>{
 wsManager.connect('visit-1','test.header.signature');invalidate.mockClear();
 clients[0].callbacks['/topic/session.visit-1']({body:JSON.stringify({orderId:'order-1'})});
 expect(invalidate).toHaveBeenCalledWith({queryKey:['orders']});expect(invalidate).toHaveBeenCalledWith({queryKey:['payment-status']});
});
it('refuses printed QR values and ignores callbacks from a replaced connection',()=>{
 wsManager.connect('visit-1','printed-qr');expect(clients).toHaveLength(0);
 wsManager.connect('visit-1','test.header.signature');const old=clients[0];wsManager.disconnect();invalidate.mockClear();old.options.onConnect();expect(invalidate).not.toHaveBeenCalled();
});
