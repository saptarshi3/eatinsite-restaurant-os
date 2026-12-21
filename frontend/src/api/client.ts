/**
 * Shared staff API client and authentication store backed by generated OpenAPI types (`schema.ts`).
 *
 * - Keeps the JWT access token in memory only via `useAuth`; refresh tokens live in an HttpOnly cookie.
 * - Attaches `Authorization: Bearer <token>` on staff requests and coordinates silent refresh using
 *   `navigator.locks` so concurrent tabs/requests do not race cookie rotation.
 * - Leaves `/api/session` and `/api/public` routes untouched so guest `X-Session-Token` credentials
 *   remain strictly isolated from staff auth.
 */
import createClient from "openapi-fetch";
import { clearGuest } from "@/utils/guestCredential";
import { sanitizeApiLinks } from "@/utils/apiLinkPolicy";



import { create } from "zustand";



import type { paths, components } from "./schema";



export type Schema<K extends keyof components["schemas"]> = components["schemas"][K];



export class ApiError extends Error { constructor(public status: number, public code: string, message: string) { super(message); } }



export function must<T>(value: T | null | undefined, name = "response field"): T { if (value == null) throw new Error(`Missing ${name}`); return value; }



export const useAuth = create<{ token: string | null; user: Schema<"AuthMe"> | null; restoring: boolean; mode: "live" | "demo" }>(() => ({ token: null, user: null, restoring: true, mode: import.meta.env.DEV && typeof sessionStorage !== "undefined" && sessionStorage.getItem("restaurant-mode") === "demo" ? "demo" : "live" }));



const http = createClient<paths>({ credentials: "include" });



function expiresSoon(token: string) { try { const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); return Number(JSON.parse(atob(part)).exp) * 1000 <= Date.now() + 30000; } catch { return true; } }
http.use({ async onRequest({ request }) {
  const path = new URL(request.url).pathname;
  if (path.startsWith("/api/session") || path.startsWith("/api/public")) return request;
  let token = useAuth.getState().token;
  // The server remains the authority; decoding expiry only schedules cookie refresh.
  if (token && !path.startsWith("/api/auth/") && !request.headers.has("Authorization") && expiresSoon(token)) { await refresh(); token = useAuth.getState().token; }
  if (token && !request.headers.has("Authorization")) request.headers.set("Authorization", `Bearer ${token}`);
  return request;
}, async onResponse({ request, response }) {
  const path = new URL(request.url).pathname;
  if (path.startsWith("/api/session") && response.status === 401) {
    const problem = await response.clone().json().catch(() => null);
    const credential = request.headers.get("X-Session-Token");
    if (credential && problem?.code === "BAD_GUEST_TOKEN") clearGuest(credential);
  }
  if (response.status === 401 && !path.startsWith("/api/session") && !path.startsWith("/api/public") && !path.startsWith("/api/staff") && path !== "/api/auth/login") useAuth.setState({ token: null, user: null, restoring: false });
  return response;
} });

export function result<T>(value: { data?: T; error?: unknown; response: Response }): T { if (!value.response.ok) { const body = value.error as { code?: string; detail?: string } | undefined; throw new ApiError(value.response.status, body?.code ?? "REQUEST_FAILED", body?.detail ?? `Request failed (${value.response.status})`); } return sanitizeApiLinks(value.data) as T; }



let refreshing: Promise<void> | null = null;



async function accept(access: Schema<"AuthAccess">) { useAuth.setState({ token: must(access.accessToken, "access token") }); const user = result(await http.GET("/api/auth/me")); must(user.userId); sessionStorage.setItem("restaurant-mode", "live"); useAuth.setState({ user, mode: "live", restoring: false }); }



export async function login(identifier: string, password: string, otp?: string) { await accept(result(await http.POST("/api/auth/login", { body: { identifier, password, ...(otp ? { otp } : {}) } }))); }



export function refresh() { if (!refreshing) { const run = async () => { const access = result(await http.POST("/api/auth/refresh")); if (useAuth.getState().mode !== "demo") await accept(access); }; refreshing = (navigator.locks ? navigator.locks.request("restaurant-staff-refresh", run) : run()).finally(() => { refreshing = null; useAuth.setState({ restoring: false }); }); } return refreshing; }



export async function restore() { if (useAuth.getState().mode === "demo") { useAuth.setState({ restoring: false }); return; } try { await refresh(); } catch { useAuth.setState({ token: null, user: null, restoring: false }); } }



export async function logout(all = false): Promise<{ ok: boolean; error?: string }> {
  let token = useAuth.getState().token;
  let failure: string | undefined;
  const revoke = async () => {
    try {
      if (all) {
      const access = result(await http.POST("/api/auth/refresh"));
      token = must(access.accessToken);
      }
      result(
        await http.POST("/api/auth/logout", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          params: { query: { all } },
        })
      );
    } catch (e) {
      failure = e instanceof Error ? e.message : "Could not sign out cleanly. Please retry.";
    }
  };
  await (navigator.locks ? navigator.locks.request("restaurant-staff-refresh", revoke) : revoke());
  if (failure) {
    // SEC-029: Do not report fake logout success or clear state silently on server error.
    return { ok: false, error: failure };
  }
  useAuth.setState({ token: null, user: null, restoring: false, mode: "live" });
  try { sessionStorage.removeItem("restaurant-mode"); } catch { /* storage may be disabled */ }
  const [{ resetLive }, { queryClient }, { useSessionStore }, { useCartStore }] = await Promise.all([
    import("@/store/useProductStore"), import("@/features/qr-ordering/app/queryClient"),
    import("@/features/qr-ordering/store/sessionStore"), import("@/features/qr-ordering/store/cartStore"),
  ]);
  resetLive();
  queryClient.clear();
  useSessionStore.getState().clearSession();
  useCartStore.getState().clearLocalCart();
  clearGuest();
  return { ok: true };
}

export const api = {



  tables: async () => result(await http.GET("/api/tables")),



  menu: async () => result(await http.GET("/api/menu")),



  categories: async () => result(await http.GET("/api/admin/menu-categories")),



  staff: async () => result(await http.GET("/api/admin/staff")),



  orders: async () => result(await http.GET("/api/orders")),



  requests: async () => result(await http.GET("/api/service-requests")),



  bills: async () => result(await http.GET("/api/bills")),



  payments: async (id: string) => result(await http.GET("/api/bills/{id}/payments", { params: { path: { id } } })),
  paymentsForBills: async (ids: string[]) => productRequest<Schema<"BillingPayment">[]>(`/api/bills/payments?${new URLSearchParams({billIds: ids.join(",")})}`),



  summary: async (id: string) => result(await http.GET("/api/tables/{id}/summary", { params: { path: { id } } })),



  createTable: async (body: Schema<"TableRequest">) => result(await http.POST("/api/admin/tables", { body })),



  editTable: async (id: string, body: Schema<"TableRequest">) => result(await http.PUT("/api/admin/tables/{id}", { params: { path: { id } }, body })),



  tableState: async (id: string, outOfService: boolean) => result(await http.PATCH("/api/admin/tables/{id}/out-of-service", { params: { path: { id } }, body: { outOfService } })),



  rotateQr: async (id: string) => result(await http.POST("/api/admin/tables/{id}/rotate-qr", { params: { path: { id } } })),



  qr: async (id: string) => result(await http.GET("/api/admin/tables/{id}/qr.png", { params: { path: { id } }, parseAs: "blob" })),



  assign: async (id: string, waiterId: string) => result(await http.PUT("/api/admin/tables/{id}/waiter", { params: { path: { id } }, body: { waiterId } })),
  unassign: async (id: string) => productRequest<void>(`/api/admin/tables/${encodeURIComponent(id)}/waiter`, { method: "DELETE" }),
  renameSection: async (fromSection: string, toSection: string) => productRequest<{ updatedTables: number }>("/api/admin/tables/sections/rename", { method: "PUT", body: JSON.stringify({ fromSection, toSection }) }),
  tableSections: async () => productRequest<Array<{ section: string; tableCount: number; totalCapacity: number; occupiedCount: number; availableCount: number; outstandingPaise: number }>>("/api/tables/sections"),
  waiterWorkloads: async () => productRequest<Array<{ waiterId: string; waiterName: string; status: string; shiftActive: boolean; assignedTableCount: number; activeSessionCount: number; tableNumbers: number[] }>>("/api/tables/waiter-workloads"),
  updatePartySize: async (id: string, partySize: number) => productRequest<Schema<"SessionState">>(`/api/tables/${encodeURIComponent(id)}/party-size`, { method: "PATCH", body: JSON.stringify({ partySize }) }),



  seat: async (id: string, partySize: number, holdOnly = false) => result(await http.POST("/api/tables/{id}/seat", { params: { path: { id } }, body: { partySize, holdOnly } })),



  free: async (id: string) => result(await http.POST("/api/tables/{id}/free", { params: { path: { id } }, body: {} })),



  createCategory: async (body: Schema<"MenuCategoryRequest">) => result(await http.POST("/api/admin/menu-categories", { body })),



  editCategory: async (id: string, body: Schema<"MenuCategoryRequest">) => result(await http.PUT("/api/admin/menu-categories/{id}", { params: { path: { id } }, body })),



  deactivateCategory: async (id: string) => result(await http.DELETE("/api/admin/menu-categories/{id}", { params: { path: { id } } })),



  createItem: async (body: Schema<"MenuItemRequest">) => result(await http.POST("/api/admin/menu-items", { body })),



  editItem: async (id: string, body: Schema<"MenuItemRequest">) => result(await http.PUT("/api/admin/menu-items/{id}", { params: { path: { id } }, body })),



  available: async (id: string, available: boolean) => result(await http.PATCH("/api/admin/menu-items/{id}/availability", { params: { path: { id } }, body: { available } })),



  image: async (id: string, image: Blob) => result(await http.POST("/api/admin/menu-items/{id}/image", { params: { path: { id } }, body: { image }, bodySerializer(body) { const form = new FormData(); form.append("image", must(body).image); return form; } })),



  invite: async () => result(await http.POST("/api/admin/invite-code/rotate")),



  document: async (id: string) => result(await http.GET("/api/admin/staff/{id}/document", { params: { path: { id } } })),



  approve: async (id: string) => result(await http.POST("/api/admin/staff/{id}/approve", { params: { path: { id } } })),



  reject: async (id: string, reason: string) => result(await http.POST("/api/admin/staff/{id}/reject", { params: { path: { id } }, body: { reason } })),



  suspend: async (id: string) => result(await http.PATCH("/api/admin/staff/{id}/suspend", { params: { path: { id } } })),



  otpSend: async (body: Schema<"StaffSend">) => result(await http.POST("/api/staff/otp/send", { body })),



  otpVerify: async (body: Schema<"StaffVerify">) => result(await http.POST("/api/staff/otp/verify", { body })),



  register: async (token: string, body: Schema<"StaffForm">) => result(await http.POST("/api/staff/register", { params: { header: { "X-Registration-Token": token } }, body, bodySerializer(fields) { const form = new FormData(); Object.entries(must(fields)).forEach(([key, value]) => { if (value != null) form.append(key, value); }); return form; } })),



  setPassword: async (token: string, newPassword: string) => result(await http.POST("/api/auth/set-password", { body: { token, newPassword } })),



  forgot: async (identifier: string) => result(await http.POST("/api/auth/forgot-password", { body: { identifier } })),



  status: async (id: string, status: NonNullable<Schema<"OrderTransition">["status"]>, reason?: string) => result(await http.PATCH("/api/orders/{id}/status", { params: { path: { id } }, body: { status, reason } })),



  quoteStaff: async (id: string, body: Schema<"OrderRequest">) => productRequest<Schema<"OrderQuote">>(`/api/tables/${encodeURIComponent(id)}/orders/quote`, { method: "POST", body: JSON.stringify(body) }),
  assisted: async (id: string, body: Schema<"OrderRequest">, key: string) => result(await http.POST("/api/tables/{id}/orders", { params: { path: { id }, header: { "Idempotency-Key": key } }, body })),



  ack: async (id: string) => result(await http.POST("/api/service-requests/{id}/ack", { params: { path: { id } } })),



  resolve: async (id: string) => result(await http.POST("/api/service-requests/{id}/resolve", { params: { path: { id } } })),



  requestBill: async (id: string, body?: { discountPaise?: number; reason?: string }) =>
    body
      ? productRequest<Schema<"BillingBill">>(`/api/bills/${encodeURIComponent(id)}/request`, { method: "POST", body: JSON.stringify(body) })
      : result(await http.POST("/api/bills/{id}/request", { params: { path: { id } } })),

  pay: async (id: string, body: { method: "CASH" | "CARD" | "UPI_QR"; amountPaise: number; reference?: string }, key: string) =>
    productRequest<Schema<"BillingPaid">>(`/api/bills/${encodeURIComponent(id)}/payments`, {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: JSON.stringify(body),
    }),



};



const guestHeader = (token: string) => ({ "X-Session-Token": token });



export const guestApi = {



  scan: async (token: string, previous?: string) => result(await http.GET("/api/public/t/{token}", { params: { path: { token } }, headers: previous ? guestHeader(previous) : {} })),



  join: async (token: string, code: string) => result(await http.POST("/api/public/t/{token}/join", { params: { path: { token } }, body: { code } })),



  current: async (g: string) => result(await http.GET("/api/session", { headers: guestHeader(g) })),



  heartbeat: async (g: string) => result(await http.POST("/api/session/heartbeat", { headers: guestHeader(g) })),



  code: async (g: string) => result(await http.GET("/api/session/join-code", { headers: guestHeader(g) })),



  menu: async (g: string) => result(await http.GET("/api/session/menu", { headers: guestHeader(g) })),



  cart: async (g: string) => result(await http.GET("/api/session/cart", { headers: guestHeader(g) })),



  cartItem: async (g: string, id: string, body: Schema<"OrderCart">) => result(await http.PUT("/api/session/cart/items/{id}", { headers: guestHeader(g), params: { path: { id } }, body })),



  quote: async (g: string, items: Schema<"OrderRequest">["items"]) => result(await http.POST("/api/session/orders/quote", { headers: guestHeader(g), body: { items } })),



  order: async (g: string, items: Schema<"OrderRequest">["items"], key: string) => result(await http.POST("/api/session/orders", { headers: guestHeader(g), params: { header: { "Idempotency-Key": key } }, body: { items } })),



  orders: async (g: string) => result(await http.GET("/api/session/orders", { headers: guestHeader(g) })),



  help: async (g: string, message?: string) => result(await http.POST("/api/session/service-requests", { headers: guestHeader(g), body: { type: "CALL_WAITER", message } })),



  requests: async (g: string) => result(await http.GET("/api/session/service-requests", { headers: guestHeader(g) })),



  bill: async (g: string) => result(await http.GET("/api/session/bill", { headers: guestHeader(g) })),



  requestBill: async (g: string) => result(await http.POST("/api/session/bill/request", { headers: guestHeader(g) })),



  receipt: async (token: string) => result(await http.GET("/api/public/receipts/{token}", { params: { path: { token } } })),



};







export async function demoMode() {
  if (!import.meta.env.DEV) throw new Error("Demo mode is available only during development");
  if (useAuth.getState().mode !== "demo") {
    const response = await logout(false);
    if (!response.ok) throw new Error(response.error ?? "Sign out failed");
  }
  sessionStorage.setItem("restaurant-mode", "demo");
  useAuth.setState({ mode: "demo", token: null, user: null, restoring: false });
}




export async function staffHeaders() { let token=useAuth.getState().token; if(!token || expiresSoon(token)){await refresh();token=useAuth.getState().token;}if(!token)throw new ApiError(401,"UNAUTHORIZED","Sign in required");return {Authorization:"Bearer "+token}; }
export async function productRequest<T>(path:string,init:RequestInit={},guest?:string):Promise<T>{
 if(!path.startsWith("/api/"))throw new Error("Invalid API route");
 const headers=new Headers(init.headers);if(guest)headers.set("X-Session-Token",guest);else for(const [key,value] of Object.entries(await staffHeaders()))headers.set(key,value);
 if(init.body && !(init.body instanceof FormData))headers.set("Content-Type","application/json");
 const response=await fetch(path,{...init,headers,credentials:"include"});
 if(response.status===401 && !guest)useAuth.setState({token:null,user:null});
 if(!response.ok){const error=await response.json().catch(()=>({}));throw new ApiError(response.status,error.code??"REQUEST_FAILED",error.detail??"Request failed");}
 return (response.status===204 || response.headers.get("content-length")==="0"?undefined:await response.text().then(v=>v?JSON.parse(v):undefined)) as T;
}
