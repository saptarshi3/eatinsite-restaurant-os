/**
 * Lifecycle state of a dining table QR session.
 */
export type SessionStatus =
  'BROWSING' | 'OCCUPIED' | 'PAYMENT_PENDING' | 'NEEDS_CLEANING' | 'CLOSED';

/**
 * Kitchen progression state of an individual order batch.
 */
export type OrderStatus = 'PLACED' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED';

/**
 * Acknowledgement lifecycle of a guest-to-staff service request.
 */
export type ServiceRequestStatus = 'SENT' | 'ACKNOWLEDGED' | 'RESOLVED';

export type DietaryPreference = 'VEG' | 'NON_VEG' | 'EGG' | 'VEGAN';

export type SpiceLevel = 0 | 1 | 2 | 3;

export type ThemeMode = 'system' | 'light' | 'dark';

/**
 * Per-restaurant visual and locale branding returned by the backend.
 */
export interface RestaurantBranding {
  name: string;
  logoUrl?: string | null;
  accentColor?: string | null;
  currencyCode?: string | null;
  currencyLocale?: string | null;
  tagline?: string | null;
}

/**
 * Active authenticated table session metadata.
 */
export interface SessionInfo {
  sessionId: string;
  tableId: string;
  tableLabel: string;
  restaurantId: string;
  status: SessionStatus;
  branding: RestaurantBranding;
  guestCount?: number;
  joinCode?: string;
  startedAt?: string;
  expiresAt?: string;
  serviceCategories?: { type: string; label: string }[];
}

/**
 * Shareable join-code payload for co-diners at the same table.
 */
export interface JoinCodeResponse {
  joinCode: string;
  expiresAt?: string;
  shareUrl?: string;
}

/**
 * Response from resolving a table QR token (`GET /api/public/t/{token}` or join).
 */
export interface EntryResponse {
  valid: boolean;
  joinRequired: boolean;
  qrToken?: string;
  token?: string;
  session?: SessionInfo;
  tableLabel?: string;
  branding?: RestaurantBranding;
  reason?: string;
}

export interface MenuModifierOption {
  id: string;
  name: string;
  priceDelta: number;
  available: boolean;
  dietary?: DietaryPreference;
}

export interface MenuModifierGroup {
  id: string;
  name: string;
  required: boolean;
  minSelect: number;
  maxSelect: number;
  options: MenuModifierOption[];
}

export interface MenuItem {
  /** Canonical live price; rupee values below are display-only legacy props. */
  pricePaise?: number;
  id: string;
  categoryId: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  price: number;
  taxNote?: string | null;
  dietary: DietaryPreference;
  spiceLevel: SpiceLevel;
  prepTimeMinutes?: number | null;
  nutritionTags?: string[];
  calories?: number | null;
  allergens?: string[];
  available: boolean;
  soldOut: boolean;
  featured?: boolean;
  tags?: string[];
  modifierGroups?: MenuModifierGroup[];
}

export interface MenuCategory {
  id: string;
  name: string;
  description?: string | null;
  sortOrder?: number;
  items: MenuItem[];
}

export interface MenuResponse {
  categories: MenuCategory[];
  dietaryFilters?: DietaryPreference[];
  updatedAt?: string;
}

export interface SelectedModifier {
  groupId: string;
  groupName?: string;
  optionId: string;
  optionName: string;
  priceDelta: number;
}

export interface CartWarning {
  code: string;
  message: string;
  itemId?: string;
  severity?: 'info' | 'warning' | 'danger';
}

export interface CartItem {
  id: string;
  menuItemId: string;
  name: string;
  imageUrl?: string | null;
  unitPrice: number;
  originalPrice?: number | null;
  quantity: number;
  lineTotal: number;
  notes?: string | null;
  dietary?: DietaryPreference;
  available?: boolean;
  soldOut?: boolean;
  selectedModifiers?: SelectedModifier[];
  addedBy?: string | { name?: string; initial?: string; avatarUrl?: string | null } | null;
}

export interface CartResponse {
  cartId?: string;
  version?: number;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  taxEstimate?: number;
  totalEstimate?: number;
  warnings?: CartWarning[];
  updatedAt?: string;
}

export interface BillTaxLine {
  label: string;
  ratePercent?: number;
  amount: number;
}

export interface OrderQuoteResponse {
  /** Exact server-priced lines, including tax expectations, used by live confirmation. */
  requestItems?: import('@/api/schema').components['schemas']['OrderLine'][];
  subtotal: number;
  taxes: BillTaxLine[];
  serviceCharge?: number;
  discount?: number;
  total: number;
  estimatedPrepMinutes?: number;
  warnings?: CartWarning[];
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  notes?: string | null;
  dietary?: DietaryPreference;
  status?: OrderStatus;
  selectedModifiers?: SelectedModifier[];
}

export interface OrderBatch {
  id: string;
  batchNumber?: number;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  total: number;
  placedAt: string;
  acceptedAt?: string | null;
  preparingAt?: string | null;
  readyAt?: string | null;
  servedAt?: string | null;
  estimatedReadyAt?: string | null;
  notes?: string | null;
}

export interface ServiceRequest {
  id: string;
  type: string;
  label?: string;
  note?: string | null;
  status: ServiceRequestStatus;
  createdAt: string;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
}

export interface PaymentMethodOption {
  id: string;
  type: string;
  label: string;
  description?: string | null;
  enabled: boolean;
  recommended?: boolean;
}

export interface BillResponse {
  invoiceNo?: string;
  billId?: string;
  sessionId: string;
  tableLabel?: string;
  status: string;
  items: OrderItem[];
  subtotal: number;
  taxes: BillTaxLine[];
  serviceCharge?: number;
  otherCharges?: BillTaxLine[];
  discount?: number;
  tipAmount?: number;
  total: number;
  paidAmount?: number;
  balanceDue: number;
  currencyCode?: string;
  paymentMethods?: PaymentMethodOption[];
  receiptUrl?: string | null;
  transactionRef?: string | null;
  generatedAt?: string;
}

export interface PaymentInitResponse {
  gatewayOrderId?: string;
  publicKey?: string;
  amountPaise?: number;
  paymentId: string;
  status: string;
  amount: number;
  currencyCode: string;
  redirectUrl?: string | null;
  upiIntentUrl?: string | null;
  clientSecret?: string | null;
  qrPayload?: string | null;
  provider?: string;
  expiresAt?: string;
}

export type PaymentExecutionStatus =
  'PENDING' | 'PROCESSING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED';

export interface PaymentStatusResponse {
  paymentId: string;
  status: PaymentExecutionStatus;
  amount: number;
  currencyCode?: string;
  paidAt?: string | null;
  receiptUrl?: string | null;
  failureReason?: string | null;
  transactionRef?: string | null;
}

export type WebSocketEventType =
  | 'SESSION_UPDATED'
  | 'CART_UPDATED'
  | 'ORDER_CREATED'
  | 'ORDER_STATUS_UPDATED'
  | 'SERVICE_REQUEST_UPDATED'
  | 'BILL_UPDATED'
  | 'PAYMENT_UPDATED'
  | 'MENU_UPDATED';

export interface WebSocketEvent<T = unknown> {
  type: WebSocketEventType;
  sessionId: string;
  timestamp: string;
  payload?: T;
}

export interface ApiErrorModel {
  status: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
  retryable: boolean;
}
