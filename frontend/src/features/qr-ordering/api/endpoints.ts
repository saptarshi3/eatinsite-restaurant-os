import { apiRequest, isApiError } from '@/features/qr-ordering/api/client';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { isMockModeEnabled } from '../lib/env';
import { isIssuedGuestCredential, mapMenu, mapScan, mapSession } from './liveContract';
import { ApiError } from './client';
import { useCartStore } from '../store/cartStore';
import { cartLines, liveCart, writeLiveCart, liveQuote, liveOrder, liveBill, liveServiceRequest } from './liveOrdering';
import type {
  BillResponse,
  CartResponse,
  EntryResponse,
  JoinCodeResponse,
  MenuItem,
  MenuResponse,
  OrderBatch,
  OrderQuoteResponse,
  PaymentInitResponse,
  PaymentStatusResponse,
  SelectedModifier,
  ServiceRequest,
  SessionInfo,
} from '@/features/qr-ordering/types/api';

// ---------------------------------------------------------------------------
// Session & QR Table Entry
// ---------------------------------------------------------------------------

export async function resolveTableToken(token: string, signal?: AbortSignal): Promise<EntryResponse> {
  const store = useSessionStore.getState();
  const previous = store.qrToken === token ? store.token : null;
  const data = await apiRequest<EntryResponse>(`/api/public/t/${encodeURIComponent(token)}`, {
    method: 'GET',
    skipAuth: true,
    headers: isIssuedGuestCredential(previous) && !isMockModeEnabled() ? { 'X-Session-Token': previous } : undefined,
    signal,
    disableRetry: true,
  });
  return isMockModeEnabled() ? { ...data, qrToken: token } : mapScan(data, token);
}

export async function joinTableSession(
  token: string,
  payload: { joinCode: string },
  signal?: AbortSignal,
): Promise<EntryResponse> {
  const data = await apiRequest<EntryResponse>(`/api/public/t/${encodeURIComponent(token)}/join`, {
    method: 'POST',
    body: isMockModeEnabled() ? payload : { code: payload.joinCode },
    skipAuth: true,
    signal,
  });
  return isMockModeEnabled() ? { ...data, qrToken: token } : mapScan(data, token);
}

export async function getSessionInfo(signal?: AbortSignal): Promise<SessionInfo> {
  const data = await apiRequest<SessionInfo>('/api/session', { method: 'GET', signal });
  return isMockModeEnabled() ? data : mapSession(data);
}

export function sendSessionHeartbeat(): Promise<void> {
  return apiRequest<void>('/api/session/heartbeat', { method: 'POST' });
}

export async function getSessionJoinCode(signal?: AbortSignal): Promise<JoinCodeResponse> {
  if (isMockModeEnabled()) return apiRequest<JoinCodeResponse>('/api/session/join-code', { method: 'GET', signal });
  const result = await apiRequest<{ code: string }>('/api/session/join-code', { method: 'GET', signal });
  return { joinCode: result.code };
}

// ---------------------------------------------------------------------------
// Menu & Discovery
// ---------------------------------------------------------------------------

export async function getSessionMenu(signal?: AbortSignal): Promise<MenuResponse> {
  const hasToken = Boolean(useSessionStore.getState().token);
  if (!isMockModeEnabled()) {
    if (!hasToken) throw new ApiError({ status: 401, code: 'GUEST_SESSION_REQUIRED', message: 'Scan your table QR to view the menu.', retryable: false });
    return mapMenu(await apiRequest<unknown>('/api/session/menu', { method: 'GET', signal }));
  }
  if (!hasToken) {
    return apiRequest<MenuResponse>('/api/menu', { method: 'GET', skipAuth: true, signal });
  }
  try {
    return await apiRequest<MenuResponse>('/api/session/menu', { method: 'GET', signal });
  } catch (error) {
    if (isApiError(error) && error.model.status === 404) {
      return apiRequest<MenuResponse>('/api/menu', { method: 'GET', skipAuth: true, signal });
    }
    throw error;
  }
}

export function getMenuSuggestions(signal?: AbortSignal): Promise<MenuItem[]> {
  return apiRequest<MenuItem[]>('/api/session/menu/suggestions', { method: 'GET', signal });
}

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------

export function getCart(signal?: AbortSignal): Promise<CartResponse> {
  if (!isMockModeEnabled()) return liveCart(signal);
  return apiRequest<CartResponse>('/api/session/cart', { method: 'GET', signal });
}

export interface ReplaceCartItemPayload {
  menuItemId: string;
  quantity: number;
  notes?: string;
  selectedModifiers?: SelectedModifier[];
}

export function replaceCart(items: ReplaceCartItemPayload[]): Promise<CartResponse> {
  if (!isMockModeEnabled()) throw new Error('Bulk cart replacement is not supported. Update individual dishes.');
  return apiRequest<CartResponse>('/api/session/cart', {
    method: 'PUT',
    body: { items },
  });
}

export function clearCart(): Promise<void> {
  if(!isMockModeEnabled() && useCartStore.getState().pendingSubmission)throw new Error('Confirm the pending order before changing the cart.');
  return apiRequest<void>('/api/session/cart', { method: 'DELETE' });
}

export interface AddCartItemPayload {
  menuItemId: string;
  quantity: number;
  notes?: string;
  selectedModifiers?: SelectedModifier[];
}

export function addCartItem(payload: AddCartItemPayload): Promise<CartResponse> {
  if (!isMockModeEnabled()) {
    if (payload.selectedModifiers?.length) throw new Error('Only preparation notes are supported.');
    return writeLiveCart(payload.menuItemId,payload.quantity,payload.notes,true);
  }
  return apiRequest<CartResponse>('/api/session/cart/items', {
    method: 'POST',
    body: payload,
  });
}

export interface UpdateCartItemPayload {
  quantity: number;
  notes?: string;
}

export function updateCartItem(
  cartItemId: string,
  payload: UpdateCartItemPayload,
): Promise<CartResponse> {
  if (!isMockModeEnabled()) return writeLiveCart(cartItemId,payload.quantity,payload.notes);
  return apiRequest<CartResponse>(`/api/session/cart/items/${encodeURIComponent(cartItemId)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function deleteCartItem(cartItemId: string): Promise<CartResponse> {
  if (!isMockModeEnabled()) {
    if(useCartStore.getState().pendingSubmission)throw new Error('Confirm the pending order before changing the cart.');
    await apiRequest<void>(`/api/session/cart/items/${encodeURIComponent(cartItemId)}`,{method:'DELETE'});
    return liveCart();
  }
  return apiRequest<CartResponse>(`/api/session/cart/items/${encodeURIComponent(cartItemId)}`, {
    method: 'DELETE',
  });
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export function quoteOrder(payload?: { notes?: string }): Promise<OrderQuoteResponse> {
  if (!isMockModeEnabled()) return liveQuote();
  return apiRequest<OrderQuoteResponse>('/api/session/orders/quote', {
    method: 'POST',
    body: payload ?? {},
  });
}

export async function placeOrder(
  payload: { notes?: string; items?:import('@/api/schema').components['schemas']['OrderLine'][] },
  idempotencyKey: string,
): Promise<OrderBatch> {
  if (!isMockModeEnabled()) {
    if (payload.notes?.trim()) throw new Error('Add preparation notes to individual dishes before ordering.');
    const previous=useCartStore.getState().pendingSubmission;
    const pending=previous??{key:idempotencyKey,items:payload.items??await cartLines()};
    useCartStore.setState({pendingSubmission:pending});
    try {
      const result=liveOrder(await apiRequest<unknown>('/api/session/orders',{method:'POST',body:{items:pending.items},idempotencyKey:pending.key}));
      useCartStore.setState({pendingSubmission:null});return result;
    } catch(error){
      // Retain the exact request after transport/5xx ambiguity; no cart re-read on retry.
      if(isApiError(error) && error.model.status>=400 && error.model.status<500 && error.model.status!==409)useCartStore.setState({pendingSubmission:null});
      if(isApiError(error) && error.model.status===409 && error.model.code!=='IDEMPOTENCY_CONFLICT')useCartStore.setState({pendingSubmission:null});
      throw error;
    }
  }
  return apiRequest<OrderBatch>('/api/session/orders', {
    method: 'POST',
    body: payload,
    idempotencyKey,
  });
}

export async function getOrders(signal?: AbortSignal): Promise<OrderBatch[]> {
  if (!isMockModeEnabled()) return (await apiRequest<unknown[]>('/api/session/orders',{signal})).map(liveOrder);
  return apiRequest<OrderBatch[]>('/api/session/orders', { method: 'GET', signal });
}

// ---------------------------------------------------------------------------
// Service Requests
// ---------------------------------------------------------------------------

export async function getServiceRequests(signal?: AbortSignal): Promise<ServiceRequest[]> {
  if(!isMockModeEnabled()) return (await apiRequest<unknown[]>('/api/session/service-requests',{signal})).map(liveServiceRequest);
  return apiRequest<ServiceRequest[]>('/api/session/service-requests', {
    method: 'GET',
    signal,
  });
}

export async function createServiceRequest(payload: {
  type: string;
  note?: string;
}): Promise<ServiceRequest> {
  if (!isMockModeEnabled()) {
    return liveServiceRequest(await apiRequest<unknown>('/api/session/service-requests',{method:'POST',body:{type:payload.type,message:payload.note}}));
  }
  return apiRequest<ServiceRequest>('/api/session/service-requests', {
    method: 'POST',
    body: payload,
  });
}

// ---------------------------------------------------------------------------
// Bill & Payment
// ---------------------------------------------------------------------------

export async function requestBill(): Promise<BillResponse> {
  if (!isMockModeEnabled()) return liveBill(await apiRequest<unknown>('/api/session/bill/request',{method:'POST'}));
  return apiRequest<BillResponse>('/api/session/bill/request', { method: 'POST' });
}

export async function getBill(signal?: AbortSignal): Promise<BillResponse> {
  if (!isMockModeEnabled()) return liveBill(await apiRequest<unknown>('/api/session/bill',{signal}));
  return apiRequest<BillResponse>('/api/session/bill', { method: 'GET', signal });
}

export interface InitiatePaymentPayload {
  shareId?: string;
  paymentMethodId: string;
  tipAmount?: number;
  returnUrl?: string;
}

export async function initiatePayment(
  payload: InitiatePaymentPayload,
  idempotencyKey?: string,
): Promise<PaymentInitResponse> {
  if (!isMockModeEnabled()) {
    const data=await apiRequest<{paymentId:string;provider:string;amountPaise:number;currency:string;gatewayOrderId:string;publicKey:string}>('/api/session/payments/start',{method:'POST',body:{shareId:payload.shareId},idempotencyKey});
    return {paymentId:data.paymentId,status:'PENDING',amount:data.amountPaise/100,currencyCode:data.currency,provider:data.provider,gatewayOrderId:data.gatewayOrderId,publicKey:data.publicKey,amountPaise:data.amountPaise};
  }
  return apiRequest<PaymentInitResponse>('/api/session/pay', {
    method: 'POST',
    body: payload,
    idempotencyKey,
  });
}

export async function getPaymentStatus(
  paymentId?: string,
  signal?: AbortSignal,
): Promise<PaymentStatusResponse> {
  if (!isMockModeEnabled()) {
    const rows=await apiRequest<{id:string;status:PaymentStatusResponse['status'];amount_paise:number;currency:string;review_reason?:string}[]>('/api/session/payments',{signal,disableRetry:true});
    const p=paymentId?rows.find(r=>r.id===paymentId):rows.at(-1);
    if(!p)throw new ApiError({status:404,code:'NOT_FOUND',message:'Payment not found.',retryable:false});
    return {paymentId:p.id,status:p.status,amount:p.amount_paise/100,currencyCode:p.currency,failureReason:p.review_reason};
  }
  const query = paymentId ? `?paymentId=${encodeURIComponent(paymentId)}` : '';
  return apiRequest<PaymentStatusResponse>(`/api/session/payment/status${query}`, {
    method: 'GET',
    signal,
    disableRetry: true,
  });
}

export function getPaymentShares(){return apiRequest<import('@/api/schema').components['schemas']['Share'][]>('/api/session/shares');}
export function simulateDevelopmentPayment(paymentId:string,captured:boolean){
  if(!import.meta.env.DEV)throw new Error('Development checkout is unavailable.');
  return apiRequest<void>(`/api/session/payments/${encodeURIComponent(paymentId)}/simulate`,{method:'POST',body:{captured}});
}
