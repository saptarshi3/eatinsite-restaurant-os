import {
  cloneInitialCategories,
  findMenuItem,
  MOCK_BRANDING,
  MOCK_SERVICE_CATEGORIES,
} from '@/features/qr-ordering/api/mockMenu';
import { wsManager } from '@/features/qr-ordering/lib/wsManager';
import type {
  BillResponse,
  CartItem,
  CartResponse,
  CartWarning,
  EntryResponse,
  JoinCodeResponse,
  MenuCategory,
  MenuItem,
  MenuResponse,
  OrderBatch,
  OrderQuoteResponse,
  OrderStatus,
  PaymentInitResponse,
  PaymentMethodOption,
  PaymentStatusResponse,
  SelectedModifier,
  ServiceRequest,
  SessionInfo,
  WebSocketEventType,
} from '@/features/qr-ordering/types/api';

const MOCK_DB_STORAGE_KEY = 'table-qr-mock-db-v1';
const MOCK_JOIN_CODE = 'AURE84';
const MOCK_RESTAURANT_ID = 'rest-aurelia-01';

const MOCK_PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: 'pm-upi',
    type: 'UPI',
    label: 'UPI Instant Pay',
    description: 'GPay, PhonePe, Paytm or any UPI app',
    enabled: true,
    recommended: true,
  },
  {
    id: 'pm-card',
    type: 'CARD',
    label: 'Credit or Debit Card',
    description: 'Visa, Mastercard, RuPay, Amex',
    enabled: true,
  },
  {
    id: 'pm-netbanking',
    type: 'NETBANKING',
    label: 'NetBanking',
    description: 'All major Indian banks',
    enabled: true,
  },
];

interface MockDbState {
  token: string | null;
  session: SessionInfo | null;
  categories: MenuCategory[];
  menuUpdatedAt: string;
  cartItems: CartItem[];
  cartVersion: number;
  cartUpdatedAt: string;
  orders: OrderBatch[];
  idempotencyOrders: Record<string, OrderBatch>;
  serviceRequests: ServiceRequest[];
  billRequested: boolean;
  billGeneratedAt: string | null;
  payments: Record<string, PaymentStatusResponse>;
  latestPaymentId: string | null;
  failNextPayment?: boolean;
}

function createFreshDb(): MockDbState {
  const now = new Date().toISOString();
  return {
    token: null,
    session: null,
    categories: cloneInitialCategories(),
    menuUpdatedAt: now,
    cartItems: [],
    cartVersion: 1,
    cartUpdatedAt: now,
    orders: [],
    idempotencyOrders: {},
    serviceRequests: [],
    billRequested: false,
    billGeneratedAt: null,
    payments: {},
    latestPaymentId: null,
  };
}

function loadDb(): MockDbState {
  if (typeof window === 'undefined') return createFreshDb();
  try {
    const raw = window.localStorage.getItem(MOCK_DB_STORAGE_KEY);
    if (!raw) return createFreshDb();
    const parsed = JSON.parse(raw) as Partial<MockDbState>;
    const fresh = createFreshDb();
    return {
      ...fresh,
      ...parsed,
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : fresh.categories,
      cartItems: Array.isArray(parsed.cartItems) ? parsed.cartItems : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      serviceRequests: Array.isArray(parsed.serviceRequests) ? parsed.serviceRequests : [],
      idempotencyOrders: parsed.idempotencyOrders ?? {},
      payments: parsed.payments ?? {},
    };
  } catch {
    return createFreshDb();
  }
}

function saveDb(db: MockDbState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota errors in private browsing
  }
}

function emitEvent(type: WebSocketEventType, sessionId: string, payload?: unknown): void {
  wsManager.emitSimulatedEvent({
    type,
    sessionId,
    timestamp: new Date().toISOString(),
    payload,
  });
}

function makeMockError(
  status: number,
  code: string,
  message: string,
  fieldErrors?: Record<string, string>,
): { status: number; code: string; message: string; fieldErrors?: Record<string, string> } {
  return { status, code, message, fieldErrors };
}

function extractTableInfo(rawToken: string): { tableId: string; tableLabel: string } {
  const cleaned = rawToken.trim().toLowerCase();
  if (cleaned === 'demo' || cleaned === 'join-demo' || cleaned === 'table-12') {
    return { tableId: 'table-12', tableLabel: 'Table 12' };
  }
  const numMatch = cleaned.match(/(\d+)/);
  if (numMatch?.[1]) {
    return { tableId: `table-${numMatch[1]}`, tableLabel: `Table ${numMatch[1]}` };
  }
  return { tableId: `table-${cleaned}`, tableLabel: `Table ${rawToken.toUpperCase()}` };
}

function createSessionForToken(rawToken: string): { token: string; session: SessionInfo } {
  const { tableId, tableLabel } = extractTableInfo(rawToken);
  const now = Date.now();
  const session: SessionInfo = {
    sessionId: `sess-${tableId}-${now.toString(36)}`,
    tableId,
    tableLabel,
    restaurantId: MOCK_RESTAURANT_ID,
    status: 'BROWSING',
    branding: MOCK_BRANDING,
    guestCount: 2,
    joinCode: MOCK_JOIN_CODE,
    startedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 4 * 60 * 60 * 1000).toISOString(),
    serviceCategories: MOCK_SERVICE_CATEGORIES,
  };
  return {
    token: `mock-guest-token-${tableId}`,
    session,
  };
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeQuoteFromItems(items: CartItem[], categories: MenuCategory[]): OrderQuoteResponse {
  let subtotal = 0;
  let maxPrep = 0;
  const warnings: CartWarning[] = [];

  for (const cartItem of items) {
    const liveItem = findMenuItem(categories, cartItem.menuItemId);
    const unavailable =
      cartItem.available === false ||
      cartItem.soldOut === true ||
      !liveItem ||
      !liveItem.available ||
      liveItem.soldOut;

    if (unavailable) {
      warnings.push({
        code: 'ITEM_UNAVAILABLE',
        message: `${cartItem.name} is currently sold out. Remove it before placing your order.`,
        itemId: cartItem.id,
        severity: 'danger',
      });
    } else if (cartItem.originalPrice != null && cartItem.originalPrice !== cartItem.unitPrice) {
      warnings.push({
        code: 'PRICE_CHANGED',
        message: `${cartItem.name} price updated from ₹${cartItem.originalPrice} to ₹${cartItem.unitPrice}.`,
        itemId: cartItem.id,
        severity: 'warning',
      });
    }

    subtotal += cartItem.unitPrice * cartItem.quantity;
    if (liveItem?.prepTimeMinutes) {
      maxPrep = Math.max(maxPrep, liveItem.prepTimeMinutes);
    }
  }

  subtotal = roundMoney(subtotal);
  const cgst = roundMoney(subtotal * 0.025);
  const sgst = roundMoney(subtotal * 0.025);
  const serviceCharge = roundMoney(subtotal * 0.05);
  const total = roundMoney(subtotal + cgst + sgst + serviceCharge);

  return {
    subtotal,
    taxes: [
      { label: 'CGST (2.5%)', ratePercent: 2.5, amount: cgst },
      { label: 'SGST (2.5%)', ratePercent: 2.5, amount: sgst },
    ],
    serviceCharge,
    discount: 0,
    total,
    estimatedPrepMinutes: maxPrep > 0 ? maxPrep : undefined,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

function buildCartResponse(db: MockDbState): CartResponse {
  const quote = computeQuoteFromItems(db.cartItems, db.categories);
  const itemCount = db.cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const taxEstimate = roundMoney(
    quote.taxes.reduce((sum, t) => sum + t.amount, 0) + (quote.serviceCharge ?? 0),
  );

  return {
    cartId: db.session ? `cart-${db.session.sessionId}` : 'cart-local',
    version: db.cartVersion,
    items: db.cartItems.map((item) => ({ ...item })),
    itemCount,
    subtotal: quote.subtotal,
    taxEstimate,
    totalEstimate: quote.total,
    warnings: quote.warnings,
    updatedAt: db.cartUpdatedAt,
  };
}

function buildBillResponse(db: MockDbState): BillResponse {
  const session = db.session;
  const consolidated = db.orders.flatMap((batch) => batch.items);
  const subtotal = roundMoney(consolidated.reduce((sum, item) => sum + item.lineTotal, 0));
  const cgst = roundMoney(subtotal * 0.025);
  const sgst = roundMoney(subtotal * 0.025);
  const serviceCharge = roundMoney(subtotal * 0.05);
  const total = roundMoney(subtotal + cgst + sgst + serviceCharge);

  const succeededPayment = Object.values(db.payments).find((p) => p.status === 'SUCCEEDED');
  const paidAmount = succeededPayment ? succeededPayment.amount : 0;
  const balanceDue = roundMoney(Math.max(0, total - paidAmount));

  return {
    billId: session ? `bill-${session.sessionId}` : 'bill-demo',
    sessionId: session?.sessionId ?? 'sess-demo',
    tableLabel: session?.tableLabel ?? 'Table 12',
    status:
      balanceDue === 0 && paidAmount > 0 ? 'PAID' : db.billRequested ? 'PAYMENT_PENDING' : 'OPEN',
    items: consolidated,
    subtotal,
    taxes: [
      { label: 'CGST (2.5%)', ratePercent: 2.5, amount: cgst },
      { label: 'SGST (2.5%)', ratePercent: 2.5, amount: sgst },
    ],
    serviceCharge,
    otherCharges: [],
    discount: 0,
    tipAmount: 0,
    total,
    paidAmount,
    balanceDue,
    currencyCode: session?.branding.currencyCode ?? 'INR',
    paymentMethods: MOCK_PAYMENT_METHODS,
    receiptUrl: succeededPayment?.receiptUrl ?? null,
    transactionRef: succeededPayment?.transactionRef ?? null,
    generatedAt: db.billGeneratedAt ?? new Date().toISOString(),
  };
}

function assertMutableCartSession(db: MockDbState): void {
  const status = db.session?.status;
  if (status === 'PAYMENT_PENDING' || status === 'NEEDS_CLEANING' || status === 'CLOSED') {
    throw makeMockError(
      409,
      'ORDERING_LOCKED',
      'Ordering is paused because the bill has already been requested for this table.',
    );
  }
}

const activeTimers = new Set<number>();

function scheduleMockTimer(delayMs: number, fn: () => void): void {
  if (typeof window === 'undefined') return;
  const id = window.setTimeout(() => {
    activeTimers.delete(id);
    fn();
  }, delayMs);
  activeTimers.add(id);
}

function scheduleOrderProgression(batchId: string, sessionId: string): void {
  const stages: { status: OrderStatus; delayMs: number; field: keyof OrderBatch }[] = [
    { status: 'ACCEPTED', delayMs: 4000, field: 'acceptedAt' },
    { status: 'PREPARING', delayMs: 9500, field: 'preparingAt' },
    { status: 'READY', delayMs: 16500, field: 'readyAt' },
    { status: 'SERVED', delayMs: 24000, field: 'servedAt' },
  ];

  for (const stage of stages) {
    scheduleMockTimer(stage.delayMs, () => {
      const db = loadDb();
      if (!db.session || db.session.sessionId !== sessionId) return;
      const batch = db.orders.find((o) => o.id === batchId);
      if (!batch) return;

      const orderRank: Record<OrderStatus, number> = {
        PLACED: 0,
        ACCEPTED: 1,
        PREPARING: 2,
        READY: 3,
        SERVED: 4,
        CANCELLED: 5,
      };
      if (orderRank[batch.status] >= orderRank[stage.status]) return;

      const now = new Date().toISOString();
      batch.status = stage.status;
      (batch as unknown as Record<string, unknown>)[stage.field] = now;
      batch.items = batch.items.map((item) => ({ ...item, status: stage.status }));
      saveDb(db);
      emitEvent('ORDER_STATUS_UPDATED', sessionId, {
        batchId: batch.id,
        status: batch.status,
      });
    });
  }
}

function scheduleServiceProgression(requestId: string, sessionId: string): void {
  scheduleMockTimer(4000, () => {
    const db = loadDb();
    if (!db.session || db.session.sessionId !== sessionId) return;
    const req = db.serviceRequests.find((r) => r.id === requestId);
    if (!req || req.status !== 'SENT') return;
    req.status = 'ACKNOWLEDGED';
    req.acknowledgedAt = new Date().toISOString();
    saveDb(db);
    emitEvent('SERVICE_REQUEST_UPDATED', sessionId, { requestId, status: req.status });
  });

  scheduleMockTimer(11000, () => {
    const db = loadDb();
    if (!db.session || db.session.sessionId !== sessionId) return;
    const req = db.serviceRequests.find((r) => r.id === requestId);
    if (!req || req.status === 'RESOLVED') return;
    req.status = 'RESOLVED';
    req.acknowledgedAt = req.acknowledgedAt ?? new Date().toISOString();
    req.resolvedAt = new Date().toISOString();
    saveDb(db);
    emitEvent('SERVICE_REQUEST_UPDATED', sessionId, { requestId, status: req.status });
  });
}

function schedulePaymentWebhook(paymentId: string, sessionId: string): void {
  scheduleMockTimer(2600, () => {
    const db = loadDb();
    if (!db.session || db.session.sessionId !== sessionId) return;
    const payment = db.payments[paymentId];
    if (!payment || payment.status === 'SUCCEEDED') return;

    const now = new Date().toISOString();
    if (db.failNextPayment) {
      db.failNextPayment = false;
      payment.status = 'FAILED';
      payment.failureReason = 'Simulated bank authorization decline. Please retry.';
      saveDb(db);
      emitEvent('PAYMENT_UPDATED', sessionId, { paymentId, status: 'FAILED' });
      return;
    }

    payment.status = 'SUCCEEDED';
    payment.paidAt = now;
    payment.transactionRef = `TXN-${paymentId.slice(-6).toUpperCase()}`;
    payment.receiptUrl = '/qr/bill';
    db.session.status = 'NEEDS_CLEANING';
    saveDb(db);

    emitEvent('PAYMENT_UPDATED', sessionId, { paymentId, status: 'SUCCEEDED' });
    emitEvent('SESSION_UPDATED', sessionId, { status: 'NEEDS_CLEANING' });
  });
}

function computeUnitPrice(menuItem: MenuItem, selectedModifiers?: SelectedModifier[]): number {
  const delta = (selectedModifiers ?? []).reduce((sum, mod) => sum + mod.priceDelta, 0);
  return roundMoney(menuItem.price + delta);
}

function modifiersMatch(a?: SelectedModifier[], b?: SelectedModifier[]): boolean {
  const listA = a ?? [];
  const listB = b ?? [];
  if (listA.length !== listB.length) return false;
  const sigA = listA
    .map((m) => `${m.groupId}:${m.optionId}`)
    .sort()
    .join('|');
  const sigB = listB
    .map((m) => `${m.groupId}:${m.optionId}`)
    .sort()
    .join('|');
  return sigA === sigB;
}

function delayWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export interface MockRequestContext {
  method: string;
  body?: unknown;
  idempotencyKey?: string;
  signal?: AbortSignal;
  skipAuth?: boolean;
  authToken?: string | null;
}

export async function handleMockRequest<T>(rawPath: string, ctx: MockRequestContext): Promise<T> {
  await delayWithSignal(110, ctx.signal);

  const [pathOnly = '', queryString = ''] = rawPath.split('?');
  const path = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  const params = new URLSearchParams(queryString);
  const method = ctx.method.toUpperCase();
  const db = loadDb();

  // 1. Public QR entry: GET /api/public/t/:token
  const entryMatch = path.match(/^\/api\/public\/t\/([^/]+)$/);
  if (method === 'GET' && entryMatch?.[1]) {
    const rawToken = decodeURIComponent(entryMatch[1]);
    if (rawToken.toLowerCase() === 'expired') {
      return {
        valid: false,
        joinRequired: false,
        reason:
          'This table QR code has expired or been rotated. Please ask your server for a fresh table card.',
      } satisfies EntryResponse as T;
    }

    if (rawToken.toLowerCase() === 'join-demo') {
      return {
        valid: true,
        joinRequired: true,
        tableLabel: 'Table 12',
        branding: MOCK_BRANDING,
      } satisfies EntryResponse as T;
    }

    const { tableId } = extractTableInfo(rawToken);
    if (!db.session || db.session.tableId !== tableId || db.session.status === 'CLOSED') {
      const fresh = createFreshDb();
      const created = createSessionForToken(rawToken);
      fresh.token = created.token;
      fresh.session = created.session;
      saveDb(fresh);
      return {
        valid: true,
        joinRequired: false,
        token: created.token,
        session: created.session,
        tableLabel: created.session.tableLabel,
        branding: created.session.branding,
      } satisfies EntryResponse as T;
    }

    return {
      valid: true,
      joinRequired: false,
      token: db.token ?? `mock-guest-token-${tableId}`,
      session: db.session,
      tableLabel: db.session.tableLabel,
      branding: db.session.branding,
    } satisfies EntryResponse as T;
  }

  // 2. Join table: POST /api/public/t/:token/join
  const joinMatch = path.match(/^\/api\/public\/t\/([^/]+)\/join$/);
  if (method === 'POST' && joinMatch?.[1]) {
    const rawToken = decodeURIComponent(joinMatch[1]);
    const payload = (ctx.body ?? {}) as { joinCode?: string };
    const code = (payload.joinCode ?? '').trim().toUpperCase();

    if (code !== MOCK_JOIN_CODE) {
      throw makeMockError(422, 'INVALID_JOIN_CODE', 'Table code did not match.', {
        joinCode: `That code does not match. Use ${MOCK_JOIN_CODE} for the demo table.`,
      });
    }

    const fresh = createFreshDb();
    const created = createSessionForToken(rawToken === 'join-demo' ? 'table-12' : rawToken);
    fresh.token = created.token;
    fresh.session = { ...created.session, status: 'OCCUPIED' };
    saveDb(fresh);

    return {
      valid: true,
      joinRequired: false,
      token: created.token,
      session: fresh.session,
      tableLabel: fresh.session.tableLabel,
      branding: fresh.session.branding,
    } satisfies EntryResponse as T;
  }

  // Public fallback menu
  if (method === 'GET' && path === '/api/menu') {
    return {
      categories: db.categories,
      dietaryFilters: ['VEG', 'NON_VEG', 'VEGAN', 'EGG'],
      updatedAt: db.menuUpdatedAt,
    } satisfies MenuResponse as T;
  }

  // All remaining endpoints require an active session
  if (!ctx.skipAuth && (!ctx.authToken || !db.session)) {
    throw makeMockError(401, 'SESSION_EXPIRED', 'Your table session has expired.');
  }

  const session = db.session!;

  // 3. Session info / heartbeat / join code
  if (method === 'GET' && path === '/api/session') {
    return session as T;
  }
  if (method === 'POST' && path === '/api/session/heartbeat') {
    return undefined as T;
  }
  if (method === 'GET' && path === '/api/session/join-code') {
    return {
      joinCode: session.joinCode ?? MOCK_JOIN_CODE,
      expiresAt: session.expiresAt,
      shareUrl:
        typeof window !== 'undefined'
          ? `${window.location.origin}/t/${encodeURIComponent(session.tableId)}`
          : undefined,
    } satisfies JoinCodeResponse as T;
  }

  // 4. Menu & suggestions
  if (method === 'GET' && path === '/api/session/menu') {
    return {
      categories: db.categories,
      dietaryFilters: ['VEG', 'NON_VEG', 'VEGAN', 'EGG'],
      updatedAt: db.menuUpdatedAt,
    } satisfies MenuResponse as T;
  }
  if (method === 'GET' && path === '/api/session/menu/suggestions') {
    const featured = db.categories
      .flatMap((c) => c.items)
      .filter((item) => item.featured && item.available && !item.soldOut);
    return featured as T;
  }

  // 5. Cart endpoints
  if (method === 'GET' && path === '/api/session/cart') {
    return buildCartResponse(db) as T;
  }

  if (method === 'DELETE' && path === '/api/session/cart') {
    assertMutableCartSession(db);
    db.cartItems = [];
    db.cartVersion += 1;
    db.cartUpdatedAt = new Date().toISOString();
    saveDb(db);
    return undefined as T;
  }

  if (method === 'PUT' && path === '/api/session/cart') {
    assertMutableCartSession(db);
    const payload = (ctx.body ?? {}) as {
      items?: {
        menuItemId: string;
        quantity: number;
        notes?: string;
        selectedModifiers?: SelectedModifier[];
      }[];
    };
    const nextItems: CartItem[] = [];
    for (const entry of payload.items ?? []) {
      const menuItem = findMenuItem(db.categories, entry.menuItemId);
      if (!menuItem || entry.quantity <= 0) continue;
      const unitPrice = computeUnitPrice(menuItem, entry.selectedModifiers);
      nextItems.push({
        id: `ci-${menuItem.id}-${Math.random().toString(36).slice(2, 7)}`,
        menuItemId: menuItem.id,
        name: menuItem.name,
        imageUrl: menuItem.imageUrl,
        unitPrice,
        quantity: entry.quantity,
        lineTotal: roundMoney(unitPrice * entry.quantity),
        notes: entry.notes ?? null,
        dietary: menuItem.dietary,
        available: menuItem.available,
        soldOut: menuItem.soldOut,
        selectedModifiers: entry.selectedModifiers,
        addedBy: { name: 'You', initial: 'Y' },
      });
    }
    db.cartItems = nextItems;
    db.cartVersion += 1;
    db.cartUpdatedAt = new Date().toISOString();
    saveDb(db);
    return buildCartResponse(db) as T;
  }

  if (method === 'POST' && path === '/api/session/cart/items') {
    assertMutableCartSession(db);
    const payload = (ctx.body ?? {}) as {
      menuItemId: string;
      quantity: number;
      notes?: string;
      selectedModifiers?: SelectedModifier[];
    };
    const menuItem = findMenuItem(db.categories, payload.menuItemId);
    if (!menuItem) {
      throw makeMockError(404, 'MENU_ITEM_NOT_FOUND', 'Dish is no longer on the menu.');
    }
    if (!menuItem.available || menuItem.soldOut) {
      throw makeMockError(409, 'ITEM_SOLD_OUT', `${menuItem.name} is currently sold out.`);
    }

    const unitPrice = computeUnitPrice(menuItem, payload.selectedModifiers);
    const existing = db.cartItems.find(
      (ci) =>
        ci.menuItemId === menuItem.id &&
        (ci.notes ?? '') === (payload.notes ?? '') &&
        modifiersMatch(ci.selectedModifiers, payload.selectedModifiers),
    );

    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + payload.quantity);
      existing.unitPrice = unitPrice;
      existing.lineTotal = roundMoney(existing.quantity * unitPrice);
    } else {
      db.cartItems.push({
        id: `ci-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        menuItemId: menuItem.id,
        name: menuItem.name,
        imageUrl: menuItem.imageUrl,
        unitPrice,
        quantity: payload.quantity,
        lineTotal: roundMoney(payload.quantity * unitPrice),
        notes: payload.notes ?? null,
        dietary: menuItem.dietary,
        available: menuItem.available,
        soldOut: menuItem.soldOut,
        selectedModifiers: payload.selectedModifiers,
        addedBy: { name: 'You', initial: 'Y' },
      });
    }

    db.cartVersion += 1;
    db.cartUpdatedAt = new Date().toISOString();
    saveDb(db);
    return buildCartResponse(db) as T;
  }

  const cartItemMatch = path.match(/^\/api\/session\/cart\/items\/([^/]+)$/);
  if (cartItemMatch?.[1]) {
    assertMutableCartSession(db);
    const cartItemId = decodeURIComponent(cartItemMatch[1]);
    const targetIndex = db.cartItems.findIndex((i) => i.id === cartItemId);
    if (targetIndex === -1) {
      throw makeMockError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was already removed.');
    }

    if (method === 'DELETE') {
      db.cartItems.splice(targetIndex, 1);
      db.cartVersion += 1;
      db.cartUpdatedAt = new Date().toISOString();
      saveDb(db);
      return buildCartResponse(db) as T;
    }

    if (method === 'PATCH') {
      const payload = (ctx.body ?? {}) as { quantity: number; notes?: string };
      if (payload.quantity <= 0) {
        db.cartItems.splice(targetIndex, 1);
      } else {
        const target = db.cartItems[targetIndex]!;
        target.quantity = Math.min(99, payload.quantity);
        target.lineTotal = roundMoney(target.unitPrice * target.quantity);
        if (payload.notes !== undefined) {
          target.notes = payload.notes || null;
        }
      }
      db.cartVersion += 1;
      db.cartUpdatedAt = new Date().toISOString();
      saveDb(db);
      return buildCartResponse(db) as T;
    }
  }

  // 6. Quote & Order submission
  if (method === 'POST' && path === '/api/session/orders/quote') {
    return computeQuoteFromItems(db.cartItems, db.categories) as T;
  }

  if (method === 'POST' && path === '/api/session/orders') {
    assertMutableCartSession(db);
    const idemKey = ctx.idempotencyKey;
    if (idemKey && db.idempotencyOrders[idemKey]) {
      return db.idempotencyOrders[idemKey] as T;
    }

    if (db.cartItems.length === 0) {
      throw makeMockError(400, 'EMPTY_CART', 'Add at least one dish before placing an order.');
    }

    const quote = computeQuoteFromItems(db.cartItems, db.categories);
    const blocking = quote.warnings?.find((w) => w.severity === 'danger');
    if (blocking) {
      throw makeMockError(409, 'ITEM_UNAVAILABLE', blocking.message);
    }

    const payload = (ctx.body ?? {}) as { notes?: string };
    const now = Date.now();
    const prepMinutes = quote.estimatedPrepMinutes ?? 18;
    const batchNumber = db.orders.length + 1;
    const batch: OrderBatch = {
      id: `ord-${now.toString(36)}`,
      batchNumber,
      status: 'PLACED',
      items: db.cartItems.map((ci) => ({
        id: `oi-${ci.id}`,
        menuItemId: ci.menuItemId,
        name: ci.name,
        quantity: ci.quantity,
        unitPrice: ci.unitPrice,
        lineTotal: ci.lineTotal,
        notes: ci.notes,
        dietary: ci.dietary,
        status: 'PLACED',
        selectedModifiers: ci.selectedModifiers,
      })),
      subtotal: quote.subtotal,
      total: quote.total,
      placedAt: new Date(now).toISOString(),
      estimatedReadyAt: new Date(now + prepMinutes * 60_000).toISOString(),
      notes: payload.notes ?? null,
    };

    db.orders.unshift(batch);
    if (idemKey) {
      db.idempotencyOrders[idemKey] = batch;
    }
    db.cartItems = [];
    db.cartVersion += 1;
    db.cartUpdatedAt = new Date(now).toISOString();
    if (session.status === 'BROWSING') {
      session.status = 'OCCUPIED';
    }
    saveDb(db);

    emitEvent('ORDER_CREATED', session.sessionId, { batchId: batch.id });
    emitEvent('SESSION_UPDATED', session.sessionId, { status: session.status });
    scheduleOrderProgression(batch.id, session.sessionId);

    return batch as T;
  }

  if (method === 'GET' && path === '/api/session/orders') {
    return db.orders as T;
  }

  // 7. Service Requests
  if (method === 'GET' && path === '/api/session/service-requests') {
    return db.serviceRequests as T;
  }

  if (method === 'POST' && path === '/api/session/service-requests') {
    const active = db.serviceRequests.find(
      (r) => r.status === 'SENT' || r.status === 'ACKNOWLEDGED',
    );
    if (active) {
      throw makeMockError(
        409,
        'ACTIVE_SERVICE_REQUEST',
        'A team member is already handling your current request.',
      );
    }

    const payload = (ctx.body ?? {}) as { type: string; note?: string };
    const matchedCat = MOCK_SERVICE_CATEGORIES.find(
      (c) => c.type.toUpperCase() === payload.type.toUpperCase(),
    );
    const req: ServiceRequest = {
      id: `srv-${Date.now().toString(36)}`,
      type: payload.type,
      label: matchedCat?.label ?? payload.type,
      note: payload.note?.trim() || null,
      status: 'SENT',
      createdAt: new Date().toISOString(),
    };
    db.serviceRequests.unshift(req);
    saveDb(db);

    emitEvent('SERVICE_REQUEST_UPDATED', session.sessionId, {
      requestId: req.id,
      status: req.status,
    });
    scheduleServiceProgression(req.id, session.sessionId);
    return req as T;
  }

  // 8. Bill & Payment
  if (method === 'POST' && path === '/api/session/bill/request') {
    if (db.orders.length === 0) {
      throw makeMockError(400, 'NO_ORDERS', 'Place at least one order before requesting the bill.');
    }
    db.billRequested = true;
    db.billGeneratedAt = db.billGeneratedAt ?? new Date().toISOString();
    session.status = 'PAYMENT_PENDING';
    saveDb(db);

    const bill = buildBillResponse(db);
    emitEvent('BILL_UPDATED', session.sessionId, { billId: bill.billId });
    emitEvent('SESSION_UPDATED', session.sessionId, { status: session.status });
    return bill as T;
  }

  if (method === 'GET' && path === '/api/session/bill') {
    if (!db.billRequested && db.orders.length === 0) {
      throw makeMockError(404, 'BILL_NOT_READY', 'No bill available yet.');
    }
    if (!db.billRequested) {
      throw makeMockError(404, 'BILL_NOT_REQUESTED', 'Bill has not been requested yet.');
    }
    return buildBillResponse(db) as T;
  }

  if (method === 'POST' && path === '/api/session/pay') {
    if (db.orders.length === 0) {
      throw makeMockError(400, 'NO_ORDERS', 'No bill balance to pay.');
    }
    if (!db.billRequested) {
      db.billRequested = true;
      db.billGeneratedAt = new Date().toISOString();
      session.status = 'PAYMENT_PENDING';
    }
    const bill = buildBillResponse(db);
    if (bill.balanceDue <= 0) {
      throw makeMockError(409, 'ALREADY_PAID', 'This bill has already been settled.');
    }

    const payload = (ctx.body ?? {}) as { paymentMethodId: string };
    const paymentId = `pay-${Date.now().toString(36)}`;
    const isUpi = payload.paymentMethodId === 'pm-upi';

    db.payments[paymentId] = {
      paymentId,
      status: 'PROCESSING',
      amount: bill.balanceDue,
      currencyCode: bill.currencyCode ?? 'INR',
      paidAt: null,
      receiptUrl: null,
      transactionRef: null,
    };
    db.latestPaymentId = paymentId;
    saveDb(db);

    schedulePaymentWebhook(paymentId, session.sessionId);

    return {
      paymentId,
      status: 'PROCESSING',
      amount: bill.balanceDue,
      currencyCode: bill.currencyCode ?? 'INR',
      provider: 'razorpay',
      upiIntentUrl: isUpi
        ? `upi://pay?pa=aurelia@icici&pn=Aurelia%20Dining&am=${bill.balanceDue}&cu=INR&tr=${paymentId}`
        : null,
      qrPayload: isUpi
        ? `upi://pay?pa=aurelia@icici&pn=Aurelia%20Dining&am=${bill.balanceDue}&cu=INR&tr=${paymentId}`
        : null,
      clientSecret: !isUpi ? `cs_mock_${paymentId}` : null,
      expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
    } satisfies PaymentInitResponse as T;
  }

  if (method === 'GET' && path === '/api/session/payment/status') {
    const requestedId = params.get('paymentId') ?? db.latestPaymentId;
    if (!requestedId || !db.payments[requestedId]) {
      throw makeMockError(404, 'PAYMENT_NOT_FOUND', 'No payment record found yet.');
    }
    return db.payments[requestedId] as T;
  }

  throw makeMockError(404, 'NOT_FOUND', `No mock handler for ${method} ${path}`);
}

// ---------------------------------------------------------------------------
// Interactive Demo Simulators (for testing live multi-device & kitchen flows)
// ---------------------------------------------------------------------------

export function simulateCoDinerCartAdd(): { addedName: string } | null {
  const db = loadDb();
  if (!db.session) return null;
  if (
    db.session.status === 'PAYMENT_PENDING' ||
    db.session.status === 'NEEDS_CLEANING' ||
    db.session.status === 'CLOSED'
  ) {
    return null;
  }

  const candidates = db.categories.flatMap((c) => c.items).filter((i) => i.available && !i.soldOut);
  const pick =
    candidates.find((i) => i.id === 'item-yuzu-tonic') ??
    candidates[Math.floor(Math.random() * candidates.length)];
  if (!pick) return null;

  const existing = db.cartItems.find(
    (ci) =>
      ci.menuItemId === pick.id && typeof ci.addedBy === 'object' && ci.addedBy?.name === 'Meera',
  );
  if (existing) {
    existing.quantity += 1;
    existing.lineTotal = roundMoney(existing.unitPrice * existing.quantity);
  } else {
    db.cartItems.push({
      id: `ci-codiner-${Date.now().toString(36)}`,
      menuItemId: pick.id,
      name: pick.name,
      imageUrl: pick.imageUrl,
      unitPrice: pick.price,
      quantity: 1,
      lineTotal: pick.price,
      dietary: pick.dietary,
      available: pick.available,
      soldOut: pick.soldOut,
      addedBy: { name: 'Meera', initial: 'M' },
    });
  }

  db.cartVersion += 1;
  db.cartUpdatedAt = new Date().toISOString();
  saveDb(db);
  emitEvent('CART_UPDATED', db.session.sessionId, { actor: 'Meera' });
  return { addedName: pick.name };
}

export function simulateToggleDishAvailability(): { itemName: string; soldOut: boolean } | null {
  const db = loadDb();
  if (!db.session) return null;

  const target = findMenuItem(db.categories, 'item-burrata-fig') ?? db.categories[0]?.items[0];
  if (!target) return null;

  const nextSoldOut = !target.soldOut;
  target.soldOut = nextSoldOut;
  target.available = !nextSoldOut;
  db.menuUpdatedAt = new Date().toISOString();

  for (const ci of db.cartItems) {
    if (ci.menuItemId === target.id) {
      ci.soldOut = nextSoldOut;
      ci.available = !nextSoldOut;
    }
  }
  saveDb(db);

  emitEvent('MENU_UPDATED', db.session.sessionId, { itemId: target.id, soldOut: nextSoldOut });
  emitEvent('CART_UPDATED', db.session.sessionId, { itemId: target.id });
  return { itemName: target.name, soldOut: nextSoldOut };
}

export function simulateAdvanceLiveStatuses(): string {
  const db = loadDb();
  if (!db.session) return 'No active session';

  let changes = 0;
  const nextStatusMap: Partial<Record<OrderStatus, OrderStatus>> = {
    PLACED: 'ACCEPTED',
    ACCEPTED: 'PREPARING',
    PREPARING: 'READY',
    READY: 'SERVED',
  };

  for (const batch of db.orders) {
    const next = nextStatusMap[batch.status];
    if (next) {
      batch.status = next;
      batch.items = batch.items.map((item) => ({ ...item, status: next }));
      changes += 1;
      emitEvent('ORDER_STATUS_UPDATED', db.session.sessionId, {
        batchId: batch.id,
        status: next,
      });
    }
  }

  for (const req of db.serviceRequests) {
    if (req.status === 'SENT') {
      req.status = 'ACKNOWLEDGED';
      req.acknowledgedAt = new Date().toISOString();
      changes += 1;
      emitEvent('SERVICE_REQUEST_UPDATED', db.session.sessionId, {
        requestId: req.id,
        status: req.status,
      });
    } else if (req.status === 'ACKNOWLEDGED') {
      req.status = 'RESOLVED';
      req.resolvedAt = new Date().toISOString();
      changes += 1;
      emitEvent('SERVICE_REQUEST_UPDATED', db.session.sessionId, {
        requestId: req.id,
        status: req.status,
      });
    }
  }

  saveDb(db);
  return changes > 0
    ? `Advanced ${changes} active update(s)`
    : 'All orders & requests already completed';
}

export function simulateNextPaymentFailure(): boolean {
  const db = loadDb();
  const next = !db.failNextPayment;
  db.failNextPayment = next;
  saveDb(db);
  return next;
}

export function resetMockDb(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(MOCK_DB_STORAGE_KEY);
  }
}
