import { beforeEach, expect, it, vi } from 'vitest';
// Static rendering uses Zustand's initial server snapshot; inject the current synthetic state.
vi.mock('../store/sessionStore',async original=>{
 const real=await original<typeof import('../store/sessionStore')>();
 return {...real,useSessionStore:Object.assign((selector:(s:ReturnType<typeof real.useSessionStore.getState>)=>unknown)=>selector(real.useSessionStore.getState()),real.useSessionStore)};
});
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CartPage } from './cart/CartPage';
import { ReviewPage } from './cart/ReviewPage';
import { ItemDetailPage } from './menu/ItemDetailPage';
import { OrdersPage } from './orders/OrdersPage';
import { BillPage } from './bill/BillPage';
import { PaymentStatusPage } from './bill/PaymentStatusPage';
import { ReceiptCard } from './bill/ReceiptCard';
import { JoinCodeInput } from './session/JoinCodeInput';
import { AppShell } from '../app/AppShell';
import { EntryPage } from './session/EntryPage';
import { useSessionStore } from '../store/sessionStore';
import { useCartStore } from '../store/cartStore';
const dish={id:'dish-1',categoryId:'cat-1',name:'Synthetic soup',price:123.45,pricePaise:12345,dietary:'VEG' as const,spiceLevel:0 as const,available:true,soldOut:false};
const cart={items:[{id:'dish-1',menuItemId:'dish-1',name:dish.name,quantity:2,unitPrice:123.45,lineTotal:246.90,notes:'No salt'}],itemCount:2,subtotal:246.90};
const order={id:'order-1',status:'READY',batchNumber:1,items:cart.items.map(i=>({...i,status:'READY'})),placedAt:'2026-12-21T00:00:00Z',subtotal:246.90,total:246.90};
const bill={billId:'bill-1',sessionId:'visit-1',invoiceNo:'SYN-0042',status:'PAYMENT_REQUESTED',items:cart.items,subtotal:246.90,taxes:[{label:'GST',amount:12.35}],total:259,balanceDue:259};
let client:QueryClient;
beforeEach(()=>{
 vi.stubEnv('VITE_USE_MOCKS','false');useSessionStore.setState({token:'test.header.signature',sessionId:'visit-1',tableId:'table-1',sessionStatus:'OCCUPIED',tableLabel:'42'});useCartStore.setState({pendingSubmission:null});
 client=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:Infinity}}});
 client.setQueryData(['cart'],cart);client.setQueryData(['menu','visit-1'],{categories:[{id:'cat-1',name:'Mains',items:[dish]}]});client.setQueryData(['orders'],[order]);client.setQueryData(['service-requests'],[]);client.setQueryData(['bill'],bill);
});
function render(element:React.ReactElement,path='/qr/cart',pattern='*'){return renderToStaticMarkup(<StaticRouter location={path}><QueryClientProvider client={client}><Routes><Route path={pattern} element={element}/></Routes></QueryClientProvider></StaticRouter>);}
it('renders persisted cart notes and quantities instead of a demo cart',()=>{const html=render(<CartPage/>);expect(html).toContain('Synthetic soup');expect(html).toContain('No salt');expect(html).toContain('Review order');});
it('disables review submission while no authoritative quote is available',()=>{const html=render(<ReviewPage/>,'/qr/review');expect(html).toContain('Order estimate');const submit=[...html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map(m=>m[0]).find(m=>m.includes("Place order"));expect(submit).toContain('disabled=""');expect(html).not.toContain('kitchen-order-note');});
it('shows notes-only item customization with the backend length limit',()=>{const html=render(<ItemDetailPage/>,'/qr/item/dish-1','/qr/item/:id');expect(html).toContain('Synthetic soup');expect(html).toContain('maxLength="200"');expect(html).not.toContain('Select required options');});
it('renders real order history and Kitchen state',()=>{const html=render(<OrdersPage/>,'/qr/orders');expect(html).toContain('Synthetic soup');expect(html).toContain('Ready');});
it('recognizes the actual PAYMENT_REQUESTED bill status',()=>{useSessionStore.setState({sessionStatus:'PAYMENT_PENDING'});const html=render(<BillPage/>,'/qr/bill');expect(html).toContain('SYN-0042');expect(html).toContain('Synthetic soup');});
it.each(['PENDING','FAILED','SUCCEEDED'] as const)('renders backend payment state %s',status=>{client.setQueryData(['payment-status','payment-1'],{paymentId:'payment-1',status,amount:259,currencyCode:'INR'});const html=render(<PaymentStatusPage/>,'/qr/payment/status?paymentId=payment-1');expect(html).toContain(status==='PENDING'?'Awaiting confirmation':status==='FAILED'?'Payment not completed':'Payment Confirmed');});
it('retains actual invoice information in ReceiptCard',()=>{const html=render(<ReceiptCard bill={bill} restaurantName="Synthetic Bistro" sessionStatus="PAYMENT_PENDING"/>);expect(html).toContain('SYN-0042');expect(html).toContain('GST');});
it('does not redirect the authenticated live Orders route to the menu',()=>{const html=render(<AppShell/>,'/qr/orders');expect(html).toContain('Primary navigation');expect(html).toContain('/qr/orders');expect(html).toContain('/qr/bill');});
it('removes disallowed zero and one characters from join input',()=>{const html=render(<JoinCodeInput value="A01B23" onChange={()=>{}}/>);expect(html).not.toContain('value="0"');expect(html).not.toContain('value="1"');});
it('keeps QR entry in a validating state before a real resolution response arrives',()=>{useSessionStore.setState({token:null,sessionId:null});const html=render(<EntryPage/>,'/qr/t/synthetic-printed-qr','/qr/t/:token');expect(html).toContain('Opening your table');expect(html).not.toContain('test.header.signature');expect(html).not.toContain('Synthetic soup');});
