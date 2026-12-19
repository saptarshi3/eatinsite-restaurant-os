import { useStore, type TableFlowState } from "./useStore";


import { create } from "zustand";


import { api, must, useAuth, type Schema } from "@/api/client";


import type { User, MenuItem, CustomerOrder, DiningTable, Bill, Payment, ServiceRequest, CartLine, OrderStatus, TableStatus } from "@/types";


type Data = { tables: Schema<"TableView">[]; categories: Schema<"MenuCategory">[]; orders: Schema<"Order">[]; staff: Schema<"StaffView">[]; bills: Schema<"BillingBill">[]; payments: Schema<"BillingPayment">[]; requests: Schema<"ServiceView">[]; carts: Record<string, CartLine[]>; loading: boolean; ready: boolean; busy: number; error: string; updatedAt: number };


const empty = (): Data => ({ tables: [], categories: [], orders: [], staff: [], bills: [], payments: [], requests: [], carts: {}, loading: false, ready: false, busy: 0, error: "", updatedAt: 0 });


export const useLiveData = create<Data>(() => empty());


const tableIds = new Map<string, string>();


const orderIds = new Map<number, string>();


const orderKeys = new Map<string, number>();


const paymentKeys = new Map<string, string>();


const assistedKeys = new Map<string, string>();


export function currentStaffId() { return useAuth.getState().mode === "live" ? useAuth.getState().user?.userId ?? "" : "u-riya"; }


export function isLive() { return useAuth.getState().mode === "live"; }


export const tableLabel = (number?: number) => `T${String(number ?? 0).padStart(2, "0")}`;


export const tableDisplay = (id: string) => tableLabel(useLiveData.getState().tables.find(t => t.id === id)?.number);
export const tableUuid = (label: string) => must(tableIds.get(label), "table ID");


export function resetLive() { useLiveData.setState(empty()); tableIds.clear(); orderIds.clear(); orderKeys.clear(); paymentKeys.clear(); assistedKeys.clear(); }


let reloadPromise: Promise<void> | null = null;


export function reloadLive() { if (reloadPromise) return reloadPromise; const user = useAuth.getState().user; if (!user?.userId) return Promise.resolve(); useLiveData.setState({ loading: true }); reloadPromise = (async () => {


  try {


    const admin = user.role === "OWNER" || user.role === "MANAGER";


    const [tables, categories, orders, staff, bills, requests] = await Promise.all([api.tables(), admin ? api.categories() : api.menu(), api.orders(), admin ? api.staff() : Promise.resolve([]), api.bills(), user.role === "CASHIER" ? Promise.resolve([]) : api.requests()]);


    const payments = (await Promise.all(bills.map(b => api.payments(must(b.id))))).flat();


    if (useAuth.getState().user?.userId !== user.userId) return;


    tables.forEach(t => tableIds.set(must(t.id), must(t.id)));


    useLiveData.setState({ tables, categories, orders, staff, bills, payments, requests, ready: true, updatedAt: Date.now() });


  } catch (e) { useLiveData.setState({ error: e instanceof Error ? e.message : "Could not load restaurant data" }); }


  finally { useLiveData.setState({ loading: false }); reloadPromise = null; }


 })(); return reloadPromise; }


export async function runLive(action: () => Promise<unknown>) { useLiveData.setState(s => ({ busy: s.busy + 1, error: "" })); try { await action(); if (reloadPromise) await reloadPromise; await reloadLive(); } catch (e) { useLiveData.setState({ error: e instanceof Error ? e.message : "Request failed" }); } finally { useLiveData.setState(s => ({ busy: Math.max(0, s.busy - 1) })); } }


const money = (paise?: number) => (paise ?? 0) / 100;


function actor(): User { const u = must(useAuth.getState().user); return { id: must(u.userId), name: u.name ?? "Staff", role: (u.role ?? "WAITER").toLowerCase() as User["role"], phone: "", status: "ACTIVE" }; }


function adapted(data: Data, demo: TableFlowState): TableFlowState {


 const me = actor();


 const tables: DiningTable[] = data.tables.map(t => ({ id: must(t.id), label: tableLabel(t.number), seats: t.capacity ?? 0, status: (t.status ?? "FREE") as TableStatus, waiterId: t.waiterId ?? null, guests: null, seatedAt: t.occupiedAt ? Date.parse(t.occupiedAt) : t.startedAt ? Date.parse(t.startedAt) : null }));


 const users: User[] = data.staff.map(u => ({ id: must(u.id), name: u.fullName ?? "Staff", email: u.email, phone: u.phone ?? "", role: (u.role ?? "WAITER").toLowerCase() as User["role"], status: (u.status ?? "PENDING") as User["status"], appliedAt: u.createdAt ? Date.parse(u.createdAt) : undefined, docName: u.registrationStatus ? "Private ID document" : undefined, rejectReason: u.rejectReason }));


 if (!users.some(u => u.id === me.id)) users.push(me);


 data.tables.forEach(t => { if (t.waiterId && !users.some(u => u.id === t.waiterId)) users.push({ id: t.waiterId, name: t.waiterName ?? "Waiter", role: "waiter", phone: "", status: "ACTIVE" }); });


 const menu: MenuItem[] = data.categories.flatMap(c => (c.items ?? []).map(m => ({ id: must(m.id), categoryId: c.id, category: c.name ?? "Menu", name: m.name ?? "Dish", description: m.description ?? "", price: money(m.pricePaise), taxRateBp: m.taxRateBp, mainNutrient: m.mainNutrient as MenuItem["mainNutrient"], diet: m.vegType === "VEG" ? "VEG" : "NON_VEG", available: !!m.available && !!c.active, backendSpiceLevel: m.spiceLevel, sortOrder: m.sortOrder, spice: Math.min(2, m.spiceLevel ?? 0) as 0 | 1 | 2, prepMinutes: m.prepMinutes ?? 0, allergens: m.allergens?.split(",").map(a => a.trim()).filter(Boolean) ?? [], variants: [], addOns: [], hue: "green" as const, imageCaption: m.name ?? "Dish", image: m.imageUrl ?? undefined, tags: m.vegType === "EGG" ? ["EGG"] : [] })));


 const orders: CustomerOrder[] = data.orders.map(o => { const id = must(o.id); if (!orderKeys.has(id)) { const key = orderKeys.size + 1; orderKeys.set(id, key); orderIds.set(key, id); } return { id: must(orderKeys.get(id)), displayId: id.slice(0, 8), apiId: id, tableId: must(o.tableId), waiterName: data.tables.find(t => t.id === o.tableId)?.waiterName ?? "Staff", status: (o.status === "PLACED" ? "NEW" : o.status) as OrderStatus, receivedAt: Date.parse(o.placedAt ?? ""), estMinutes: Math.max(0, Math.ceil((Date.parse(o.estimatedReadyAt ?? "") - Date.parse(o.placedAt ?? "")) / 60000)) || 0, batch: o.batchNo ?? 1, items: (o.items ?? []).map(i => ({ id: must(i.id), menuItemId: must(i.menuItemId), name: i.name ?? "Dish", qty: i.qty ?? 0, unitPrice: money(i.unitPricePaise), status: (i.status === "PLACED" ? "NEW" : i.status) as OrderStatus, note: i.notes, addOnLabels: [] })) }; });


 const bills: Bill[] = data.bills.map(b => ({ id: must(b.id), displayId: b.invoiceNo ?? b.id?.slice(0, 8), tableId: must(b.tableId), status: b.status === "PAID" ? "PAID" : b.status === "VOID" ? "VOID" : b.status === "WRITTEN_OFF" ? "WRITTEN_OFF" : "PENDING", sourceStatus: b.status, subtotal: money(b.totals?.subtotalPaise), gst: money(b.totals?.taxPaise), serviceCharge: money(b.totals?.serviceChargePaise), discount: money(b.totals?.discountPaise), total: money(b.totals?.totalPaise), dueAmount: money(b.duePaise), paidAmount: money(b.paidPaise), requestedAt: b.paidAt ? Date.parse(b.paidAt) : Date.now(), paidAt: b.paidAt ? Date.parse(b.paidAt) : undefined, lines: (b.lines ?? []).map(l => ({ name: l.name ?? "Dish", qty: l.qty ?? 0, amount: money((l.unitPricePaise ?? 0) * (l.qty ?? 0)) })) }));


 const payments: Payment[] = data.payments.map(p => ({ id: must(p.id), billId: must(p.billId), tableId: data.bills.find(b => b.id === p.billId)?.tableId ?? "", method: p.method === "CASH" ? "Cash" : p.method === "ONLINE" ? "Online" : "Card", amount: money((p.amountPaise??0)-((p as typeof p & {refundedPaise?:number}).refundedPaise??0)), status: p.status === "SUCCEEDED" ? "PAID" : p.status === "REFUNDED" ? "REFUNDED" : p.status === "FAILED" ? "FAILED" : "PENDING", at: Date.parse(p.createdAt ?? ""), reference: p.reference }));


 const requests: ServiceRequest[] = data.requests.map(r => ({ id: must(r.id), tableId: must(r.tableId), type: r.type === "BILL" ? "BILL" : "WAITER_CALL", message: r.message ?? (r.type === "BILL" ? "Bill requested" : "Waiter requested"), at: Date.parse(r.createdAt ?? ""), status: r.status as ServiceRequest["status"] }));


 const today = new Date().toDateString(); const collected = () => payments.filter(p => p.status === "PAID" && new Date(p.at).toDateString() === today).reduce((n, p) => n + p.amount, 0);


 const weeklySales = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { day: d.toLocaleDateString("en", { weekday: "short" }), value: payments.filter(p => new Date(p.at).toDateString() === d.toDateString()).reduce((n, p) => n + p.amount, 0) }; });


 const currentOrders = (label: string) => { const session = data.tables.find(t => t.id === label)?.sessionId; return orders.filter(o => o.tableId === label && data.orders.find(a => a.id === orderIds.get(o.id))?.sessionId === session); };


 const billFor = (label: string) => { const sid = data.tables.find(t => t.id === label)?.sessionId; return bills.find(b => data.bills.find(a => a.id === b.id)?.sessionId === sid); };


 const localCart = (label: string) => useLiveData.getState().carts[label] ?? [];


 const saveCart = (label: string, lines: CartLine[]) => useLiveData.setState(s => ({ carts: { ...s.carts, [label]: lines } }));


 const unsupported = () => { useLiveData.setState({ error: "This action is unavailable in the current backend milestone" }); };


 return { ...demo, tables, users, menu, orders, bills, payments, requests, carts: data.carts, weeklySales, activity: [],


  tableById: id => tables.find(t => t.id === id), waiterName: id => users.find(u => u.id === id)?.name ?? "Unassigned", activeStaff: () => users.filter(u => u.status === "ACTIVE" && u.role !== "owner"), pendingApplications: () => users.filter(u => u.status === "PENDING"), ordersForTable: currentOrders, cartForTable: localCart, billForTable: billFor, requestsForTable: id => requests.filter(r => r.tableId === id), openRequests: () => requests.filter(r => r.status !== "RESOLVED"), todaySales: collected, collectedToday: collected, ordersToday: () => orders.filter(o => new Date(o.receivedAt).toDateString() === today).length, tablesInUse: () => tables.filter(t => !["FREE", "OUT_OF_SERVICE"].includes(t.status)).length, avgBill: () => { const paid = bills.filter(b => b.status === "PAID" && b.paidAt && new Date(b.paidAt).toDateString() === today); return paid.length ? paid.reduce((n, b) => n + b.total, 0) / paid.length : 0; }, kitchenCounts: () => ({ newCount: orders.filter(o => o.status === "NEW").length, preparing: orders.filter(o => o.status === "PREPARING").length, ready: orders.filter(o => o.status === "READY").length }),


  addTable: seats => runLive(() => api.createTable({ number: Math.max(0, ...data.tables.map(t => t.number ?? 0)) + 1, capacity: seats })), toggleOutOfService: id => runLive(() => api.tableState(tableUuid(id), tables.find(t => t.id === id)?.status !== "OUT_OF_SERVICE")), assignWaiter: (id, waiter) => waiter ? runLive(() => api.assign(tableUuid(id), waiter)) : unsupported(), seatGuests: (id, count, waiter) => runLive(async () => { if (waiter) await api.assign(tableUuid(id), waiter); await api.seat(tableUuid(id), count); }), createTableSession: id => runLive(() => api.seat(tableUuid(id), 1)), markTableCleaned: id => runLive(() => api.free(tableUuid(id))), freeTable: id => runLive(() => api.free(tableUuid(id))), transitionTableStatus: unsupported, setGuestCount: unsupported,


  addToCart: (id, line) => { const dish = menu.find(m => m.id === line.menuItemId); saveCart(id, [...localCart(id), { ...line, id: crypto.randomUUID(), name: dish?.name ?? "Dish" }]); }, updateCartQty: (id, line, delta) => saveCart(id, localCart(id).map(l => l.id === line ? { ...l, qty: l.qty + delta } : l).filter(l => l.qty > 0)), setCartQty: (id, line, qty) => saveCart(id, localCart(id).map(l => l.id === line ? { ...l, qty } : l).filter(l => l.qty > 0)), removeCartLine: (id, line) => saveCart(id, localCart(id).filter(l => l.id !== line)), clearCart: id => saveCart(id, []), cartTotals: id => { const lines = localCart(id); return { subtotal: lines.reduce((n, l) => n + l.qty * l.unitPrice, 0), gst: 0, total: lines.reduce((n, l) => n + l.qty * l.unitPrice, 0), count: lines.reduce((n, l) => n + l.qty, 0) }; }, orderingLocked: id => ["PAYMENT_PENDING", "NEEDS_CLEANING", "OUT_OF_SERVICE"].includes(tables.find(t => t.id === id)?.status ?? ""),


  createOrderBatch: id => { const lines = localCart(id); if (!lines.length) return null; const fingerprint = id + JSON.stringify(lines); if (!assistedKeys.has(fingerprint)) assistedKeys.set(fingerprint, crypto.randomUUID()); void runLive(async () => { await api.assisted(tableUuid(id), { items: lines.map(l => ({ menuItemId: l.menuItemId, qty: l.qty, notes: l.note, expectedUnitPricePaise: Math.round(l.unitPrice * 100) })) }, must(assistedKeys.get(fingerprint))); saveCart(id, []); assistedKeys.delete(fingerprint); }); return null; },


  setOrderStatus: (id, status) => runLive(() => api.status(must(orderIds.get(id)), status === "NEW" ? "PLACED" : status)), requestTableBill: id => runLive(async () => { const bill = billFor(id); if (!bill) throw new Error("Place an order before requesting a bill"); await api.requestBill(bill.id); }), completeDemoPayment: (id, method, reference) => { const bill = billFor(id); if (!bill) { unsupported(); return; } return recordLivePayment(bill.id, method, Math.round((bill.dueAmount ?? bill.total) * 100), reference); }, recordCounterPayment: id => { const b = bills.find(b => b.id === id); if (b) return recordLivePayment(id, "Cash", Math.round((b.dueAmount ?? b.total) * 100)); }, acknowledgeRequest: id => runLive(() => api.ack(id)), resolveRequest: id => runLive(() => api.resolve(id)), createServiceRequest: unsupported,


  approveApplication: id => runLive(() => api.approve(id)), rejectApplication: (id, reason) => runLive(() => api.reject(id, reason)), suspendStaff: id => runLive(() => api.suspend(id)), reactivateStaff: unsupported, submitWaiterApplication: unsupported,


  addMenuItem: item => saveLiveItem(item), updateMenuItem: (id, patch) => { const current = menu.find(m => m.id === id); if (!current) return; if (Object.keys(patch).length === 1 && patch.available != null) return runLive(() => api.available(id, patch.available!)); return saveLiveItem({ ...current, ...patch }, id); }, deleteMenuItem: id => runLive(() => api.available(id, false)), resetDemo: unsupported,


 };


}


function productStoreHook<T = TableFlowState>(selector?: (s: TableFlowState) => T): T { const demo = useStore(); const data = useLiveData(); const auth = useAuth(); const store = auth.mode === "live" && auth.user ? adapted(data, demo) : demo; return (selector ? selector(store) : store) as T; }


export const useProductStore = Object.assign(productStoreHook, { getState: (): TableFlowState => { const auth = useAuth.getState(); return auth.mode === "live" && auth.user ? adapted(useLiveData.getState(), useStore.getState()) : useStore.getState(); } });
export async function saveLiveItem(item: Omit<MenuItem, "id">, id?: string, photo?: File) { return runLive(async () => { let category = useLiveData.getState().categories.find(c => item.categoryId ? c.id === item.categoryId : c.name === item.category); if (!category) { const created = await api.createCategory({ name: item.category, sortOrder: useLiveData.getState().categories.length, active: true }); category = { id: must(created.id), name: item.category }; } const body: Schema<"MenuItemRequest"> = { categoryId: must(category.id), name: item.name, description: item.description, pricePaise: Math.round(item.price * 100), taxRateBp: item.taxRateBp ?? 500, vegType: item.tags?.includes("EGG") ? "EGG" : item.diet, spiceLevel: item.backendSpiceLevel ?? item.spice, mainNutrient: item.mainNutrient ?? "NONE", allergens: item.allergens.join(", "), prepMinutes: item.prepMinutes, sortOrder: item.sortOrder ?? 0 }; if (!id) id = must((await api.createItem(body)).id); else await api.editItem(id, body); if (!item.available) await api.available(id, false); if (photo) await api.image(id, photo); }); }


export async function recordLivePayment(id: string, method: string, amountPaise: number, reference?: string) { return runLive(async () => { if (method !== "Cash" && method !== "Card") throw new Error("Only cash or card at the counter is available"); const bill = useLiveData.getState().bills.find(b => b.id === id); if (bill?.status === "OPEN") await api.requestBill(id); const signature = `${id}:${method}:${amountPaise}:${reference ?? ""}`; if (!paymentKeys.has(signature)) paymentKeys.set(signature, crypto.randomUUID()); await api.pay(id, { method: method === "Cash" ? "CASH" : "CARD", amountPaise, reference }, must(paymentKeys.get(signature))); paymentKeys.delete(signature); }); }


