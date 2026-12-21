// ---------- Core domain types ----------

export type TableStatus =
  | "FREE"
  | "BROWSING"
  | "OCCUPIED"
  | "PAYMENT_PENDING"
  | "NEEDS_CLEANING"
  | "RESERVED"
  | "OUT_OF_SERVICE";

export type FloorZone = string;

export interface DiningTable {
  id: string; // Stable backend UUID in live mode
  label?: string;
  sessionId?: string;
  sessionStatus?: string;
  section?: string | null;
  seats: number;
  remainingSeats?: number | null;
  floor?: FloorZone;
  status: TableStatus;
  waiterId: string | null;
  guests: number | null;
  seatedAt: number | null; // epoch ms when current status began
  nextReservationId?: string | null;
  nextReservationAt?: number | null;
  nextReservationPartySize?: number | null;
  nextReservationStatus?: string | null;
  nextReservationGuestName?: string | null;
}

export type StaffRole = "owner" | "manager" | "waiter" | "cashier" | "kitchen";
export type StaffStatus = "ACTIVE" | "PENDING" | "REJECTED" | "SUSPENDED" | "INVITED";

export interface User {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  email?: string;
  status: StaffStatus;
  docName?: string;
  appliedAt?: number;
  rejectReason?: string;
  shift?: "LUNCH" | "DINNER";
}

export type DietMarker = "VEG" | "NON_VEG";

export interface MenuVariant {
  id: string;
  label: string;
  priceDelta: number; // replaces base price if isFullPrice
  isFullPrice?: boolean;
}

export interface MenuAddOn {
  id: string;
  label: string;
  price: number;
  group?: string;
}

export type MenuBadge = "bestseller" | "signature" | "chef";

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  categoryId?: string;
  price: number;
  taxRateBp?: number;
  mainNutrient?: "PROTEIN" | "CARBS" | "BOTH" | "NONE";
  diet: DietMarker;
  available: boolean;
  backendSpiceLevel?: number;
  sortOrder?: number;
  spice: 0 | 1 | 2; // 0 mild,1 medium,2 hot default
  prepMinutes: number;
  allergens: string[];
  variants: MenuVariant[];
  addOns: MenuAddOn[];
  hue: "green" | "amber" | "blue" | "red" | "purple" | "orange";
  popular?: boolean;
  imageCaption: string;
  /** Editorial / product metadata used by the premium QR experience. */
  image?: string;
  longDescription?: string;
  ingredients?: string[];
  mayContain?: string[];
  tags?: string[];
  badge?: MenuBadge | null;
  pairingIds?: string[];
  addOnRule?: { max: number; min?: number };
}

export type OrderStatus = "NEW" | "ACCEPTED" | "PREPARING" | "READY" | "SERVED" | "CANCELLED";

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  qty: number;
  unitPrice: number;
  addOnTotal?: number;
  variantLabel?: string;
  spice?: string;
  addOnLabels: string[];
  note?: string;
  status: OrderStatus;
}

export interface CustomerOrder {
  id: number; // UI display key; API UUID is retained separately
  displayId?: string;
  apiId?: string;
  sessionId?: string;
  tableId: string;
  waiterName: string;
  items: OrderItem[];
  status: OrderStatus;
  receivedAt: number;
  startedAt?: number;
  readyAt?: number;
  servedAt?: number;
  estMinutes: number;
  batch: number;
}

export interface CartLine {
  id: string;
  name: string;
  menuItemId: string;
  qty: number;
  variantId?: string;
  variantLabel?: string;
  unitPrice: number; // variant-adjusted
  spice?: string;
  addOnIds: string[];
  addOnLabels: string[];
  addOnTotal: number;
  note?: string;
}

export type PaymentMethod = "UPI" | "Cash" | "Card" | "Split" | "Online" | "Unknown";
export type BillStatus = "PENDING" | "PAID" | "VOID" | "WRITTEN_OFF";

export interface BillDiscount {
  id: string;
  label: string;
  amount: number;
}

export interface Bill {
  displayId?: string;
  dueAmount?: number;
  paidAmount?: number;
  sourceStatus?: string;
  id: string;
  tableId: string;
  lines: { name: string; qty: number; amount: number }[];
  subtotal: number;
  discount?: number;
  discounts?: BillDiscount[];
  gst: number;
  gstRate?: number;
  serviceCharge?: number;
  total: number;
  status: BillStatus;
  method?: PaymentMethod;
  requestedAt: number;
  paidAt?: number;
  paymentReference?: string;
}

export type PaymentStatus = "PAID" | "PENDING" | "REFUNDED" | "FAILED";

export interface Payment {
  id: string;
  billId: string;
  tableId: string;
  method: PaymentMethod;
  sourceMethod?: string;
  amount: number;
  status: PaymentStatus;
  at: number;
  reference?: string;
}

export type RequestType = "WAITER_CALL" | "CUTLERY" | "WATER" | "BILL";
export type RequestStatus = "OPEN" | "ACKNOWLEDGED" | "RESOLVED" | "ESCALATED";

export interface ServiceRequest {
  id: string;
  tableId: string;
  tableLabel?: string;
  type: RequestType;
  message: string;
  at: number;
  status: RequestStatus;
}

export type ActivityKind =
  | "NEW_ORDER"
  | "BILL_REQUEST"
  | "WAITER_CALL"
  | "PAYMENT"
  | "CLEANED"
  | "STAFF";

export interface Activity {
  id: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  at: number;
}

export interface WeeklySalesPoint {
  day: string;
  value: number;
}
