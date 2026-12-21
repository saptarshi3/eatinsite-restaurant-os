import type {
  BillStatus,
  OrderStatus,
  PaymentStatus,
  RequestStatus,
  StaffStatus,
  TableStatus,
} from "@/types";

export type StatusTone =
  | "neutral"
  | "success"
  | "info"
  | "danger"
  | "warning"
  | "reserved"
  | "muted";

export type StatusIconKey =
  | "check-circle"
  | "eye"
  | "users"
  | "receipt"
  | "sparkles"
  | "calendar"
  | "ban"
  | "clock"
  | "flame"
  | "bell"
  | "x-circle"
  | "alert-triangle"
  | "shield-check"
  | "user-minus";

export interface StatusPresentation {
  label: string;
  shortLabel: string;
  tone: StatusTone;
  icon: StatusIconKey;
  description: string;
  badgeClass: string;
  dotClass: string;
  tileClass: string;
  /** Accessible surface/ink/chair tokens for architectural floor blueprint */
  blueprint: {
    bg: string;
    border: string;
    ink: string;
    chairFill: string;
    chairStroke: string;
  };
}

/**
 * Single authoritative status presentation map for TableFlow.
 * Ensures Seated (rose/crimson #BE123C) and Bill due (amber #B45309) are
 * unmistakably distinct on low-cost TN/LCD tablets and identical across every view.
 */
export const TABLE_STATUS_META: Record<TableStatus, StatusPresentation> = {
  FREE: {
    label: "Available",
    shortLabel: "Open",
    tone: "success",
    icon: "check-circle",
    description: "Clean and ready for seating.",
    badgeClass: "chip bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-600",
    tileClass: "bg-emerald-50/80 border-emerald-200 hover:border-emerald-400",
    blueprint: {
      bg: "#ECFDF5",
      border: "#A7F3D0",
      ink: "#065F46",
      chairFill: "#059669",
      chairStroke: "#6EE7B7",
    },
  },
  BROWSING: {
    label: "Browsing",
    shortLabel: "Browse",
    tone: "info",
    icon: "eye",
    description: "Guests scanned the QR code and are browsing.",
    badgeClass: "chip bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-200",
    dotClass: "bg-blue-600",
    tileClass: "bg-blue-50/80 border-blue-200 hover:border-blue-400",
    blueprint: {
      bg: "#EFF6FF",
      border: "#BFDBFE",
      ink: "#1E40AF",
      chairFill: "#1D4ED8",
      chairStroke: "#93C5FD",
    },
  },
  OCCUPIED: {
    label: "Seated",
    shortLabel: "Seated",
    tone: "danger",
    icon: "users",
    description: "Guests have active orders and are being served.",
    badgeClass: "chip bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
    dotClass: "bg-rose-700",
    tileClass: "bg-rose-50/80 border-rose-200 hover:border-rose-400",
    blueprint: {
      bg: "#FFF1F2",
      border: "#FECDD3",
      ink: "#9F1239",
      chairFill: "#BE123C",
      chairStroke: "#FDA4AF",
    },
  },
  PAYMENT_PENDING: {
    label: "Bill due",
    shortLabel: "Bill",
    tone: "warning",
    icon: "receipt",
    description: "Bill requested and awaiting settlement.",
    badgeClass: "chip bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-300",
    dotClass: "bg-amber-600",
    tileClass: "bg-amber-50/90 border-amber-300 hover:border-amber-500",
    blueprint: {
      bg: "#FFFBEB",
      border: "#FCD34D",
      ink: "#92400E",
      chairFill: "#B45309",
      chairStroke: "#F59E0B",
    },
  },
  NEEDS_CLEANING: {
    label: "Cleaning",
    shortLabel: "Clean",
    tone: "neutral",
    icon: "sparkles",
    description: "Payment settled. Clear and reset the table.",
    badgeClass: "chip bg-slate-100 text-slate-800 ring-1 ring-inset ring-slate-300",
    dotClass: "bg-slate-600",
    tileClass: "bg-slate-100 border-slate-300 hover:border-slate-400",
    blueprint: {
      bg: "#F1F5F9",
      border: "#CBD5E1",
      ink: "#334155",
      chairFill: "#475569",
      chairStroke: "#94A3B8",
    },
  },
  RESERVED: {
    label: "Reserved",
    shortLabel: "Booked",
    tone: "reserved",
    icon: "calendar",
    description: "Held for an upcoming reservation.",
    badgeClass: "chip bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200",
    dotClass: "bg-teal-700",
    tileClass: "bg-teal-50/80 border-teal-200 hover:border-teal-400",
    blueprint: {
      bg: "#F0FDFA",
      border: "#99F6E4",
      ink: "#115E59",
      chairFill: "#0F766E",
      chairStroke: "#5EEAD4",
    },
  },
  OUT_OF_SERVICE: {
    label: "Out of service",
    shortLabel: "Offline",
    tone: "muted",
    icon: "ban",
    description: "Temporarily unavailable for seating.",
    badgeClass: "chip bg-gray-100 text-gray-700 ring-1 ring-inset ring-gray-300",
    dotClass: "bg-gray-500",
    tileClass: "bg-gray-100 border-gray-300 hover:border-gray-400",
    blueprint: {
      bg: "#F3F4F6",
      border: "#D1D5DB",
      ink: "#4B5563",
      chairFill: "#6B7280",
      chairStroke: "#9CA3AF",
    },
  },
};

export const ORDER_STATUS_META: Record<OrderStatus, StatusPresentation> = {
  NEW: {
    label: "Order received",
    shortLabel: "New",
    tone: "info",
    icon: "bell",
    description: "Received by kitchen, awaiting acceptance.",
    badgeClass: "chip bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-200",
    dotClass: "bg-blue-600",
    tileClass: "bg-blue-50/80 border-blue-200",
    blueprint: TABLE_STATUS_META.BROWSING.blueprint,
  },
  ACCEPTED: {
    label: "Accepted",
    shortLabel: "Accepted",
    tone: "reserved",
    icon: "check-circle",
    description: "Acknowledged by kitchen staff.",
    badgeClass: "chip bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200",
    dotClass: "bg-teal-700",
    tileClass: "bg-teal-50/80 border-teal-200",
    blueprint: TABLE_STATUS_META.RESERVED.blueprint,
  },
  PREPARING: {
    label: "Preparing",
    shortLabel: "Cooking",
    tone: "warning",
    icon: "flame",
    description: "Being cooked in the kitchen.",
    badgeClass: "chip bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-300",
    dotClass: "bg-amber-600",
    tileClass: "bg-amber-50/90 border-amber-300",
    blueprint: TABLE_STATUS_META.PAYMENT_PENDING.blueprint,
  },
  READY: {
    label: "Ready to serve",
    shortLabel: "Ready",
    tone: "success",
    icon: "check-circle",
    description: "Plated and ready for pickup.",
    badgeClass: "chip bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-600",
    tileClass: "bg-emerald-50/80 border-emerald-200",
    blueprint: TABLE_STATUS_META.FREE.blueprint,
  },
  SERVED: {
    label: "Served",
    shortLabel: "Served",
    tone: "neutral",
    icon: "check-circle",
    description: "Delivered to the table.",
    badgeClass: "chip bg-slate-100 text-slate-800 ring-1 ring-inset ring-slate-300",
    dotClass: "bg-slate-600",
    tileClass: "bg-slate-100 border-slate-300",
    blueprint: TABLE_STATUS_META.NEEDS_CLEANING.blueprint,
  },
  CANCELLED: {
    label: "Cancelled",
    shortLabel: "Cancelled",
    tone: "muted",
    icon: "x-circle",
    description: "Order cancelled.",
    badgeClass: "chip bg-gray-100 text-gray-700 ring-1 ring-inset ring-gray-300",
    dotClass: "bg-gray-500",
    tileClass: "bg-gray-100 border-gray-300",
    blueprint: TABLE_STATUS_META.OUT_OF_SERVICE.blueprint,
  },
};

export const BILL_STATUS_META: Record<BillStatus, StatusPresentation> = {
  PENDING: {
    label: "Bill due",
    shortLabel: "Pending",
    tone: "warning",
    icon: "receipt",
    description: "Awaiting customer or counter payment.",
    badgeClass: "chip bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-300",
    dotClass: "bg-amber-600",
    tileClass: "bg-amber-50/90 border-amber-300",
    blueprint: TABLE_STATUS_META.PAYMENT_PENDING.blueprint,
  },
  PAID: {
    label: "Paid",
    shortLabel: "Paid",
    tone: "success",
    icon: "check-circle",
    description: "Fully settled.",
    badgeClass: "chip bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-600",
    tileClass: "bg-emerald-50/80 border-emerald-200",
    blueprint: TABLE_STATUS_META.FREE.blueprint,
  },
  VOID: {
    label: "Void",
    shortLabel: "Void",
    tone: "muted",
    icon: "ban",
    description: "Voided bill.",
    badgeClass: "chip bg-gray-100 text-gray-700 ring-1 ring-inset ring-gray-300",
    dotClass: "bg-gray-500",
    tileClass: "bg-gray-100 border-gray-300",
    blueprint: TABLE_STATUS_META.OUT_OF_SERVICE.blueprint,
  },
  WRITTEN_OFF: {
    label: "Written off",
    shortLabel: "Written off",
    tone: "danger",
    icon: "alert-triangle",
    description: "Marked uncollectible.",
    badgeClass: "chip bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
    dotClass: "bg-rose-700",
    tileClass: "bg-rose-50/80 border-rose-200",
    blueprint: TABLE_STATUS_META.OCCUPIED.blueprint,
  },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, StatusPresentation> = {
  PAID: {
    label: "Paid",
    shortLabel: "Paid",
    tone: "success",
    icon: "check-circle",
    description: "Payment settled.",
    badgeClass: "chip bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-600",
    tileClass: "bg-emerald-50/80 border-emerald-200",
    blueprint: TABLE_STATUS_META.FREE.blueprint,
  },
  PENDING: {
    label: "Pending",
    shortLabel: "Pending",
    tone: "warning",
    icon: "clock",
    description: "Awaiting confirmation.",
    badgeClass: "chip bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-300",
    dotClass: "bg-amber-600",
    tileClass: "bg-amber-50/90 border-amber-300",
    blueprint: TABLE_STATUS_META.PAYMENT_PENDING.blueprint,
  },
  REFUNDED: {
    label: "Refunded",
    shortLabel: "Refunded",
    tone: "info",
    icon: "receipt",
    description: "Refunded to customer.",
    badgeClass: "chip bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-200",
    dotClass: "bg-blue-600",
    tileClass: "bg-blue-50/80 border-blue-200",
    blueprint: TABLE_STATUS_META.BROWSING.blueprint,
  },
  FAILED: {
    label: "Failed",
    shortLabel: "Failed",
    tone: "danger",
    icon: "x-circle",
    description: "Payment failed.",
    badgeClass: "chip bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
    dotClass: "bg-rose-700",
    tileClass: "bg-rose-50/80 border-rose-200",
    blueprint: TABLE_STATUS_META.OCCUPIED.blueprint,
  },
};

export const REQUEST_STATUS_META: Record<RequestStatus, StatusPresentation> = {
  OPEN: {
    label: "Open",
    shortLabel: "Open",
    tone: "danger",
    icon: "bell",
    description: "Needs staff response.",
    badgeClass: "chip bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
    dotClass: "bg-rose-700",
    tileClass: "bg-rose-50/80 border-rose-200",
    blueprint: TABLE_STATUS_META.OCCUPIED.blueprint,
  },
  ACKNOWLEDGED: {
    label: "Acknowledged",
    shortLabel: "Ack",
    tone: "warning",
    icon: "clock",
    description: "Staff member is attending.",
    badgeClass: "chip bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-300",
    dotClass: "bg-amber-600",
    tileClass: "bg-amber-50/90 border-amber-300",
    blueprint: TABLE_STATUS_META.PAYMENT_PENDING.blueprint,
  },
  ESCALATED: {
    label: "Escalated",
    shortLabel: "Escalated",
    tone: "danger",
    icon: "alert-triangle",
    description: "Escalated to manager.",
    badgeClass: "chip bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
    dotClass: "bg-rose-700",
    tileClass: "bg-rose-50/80 border-rose-200",
    blueprint: TABLE_STATUS_META.OCCUPIED.blueprint,
  },
  RESOLVED: {
    label: "Resolved",
    shortLabel: "Done",
    tone: "success",
    icon: "check-circle",
    description: "Completed.",
    badgeClass: "chip bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-600",
    tileClass: "bg-emerald-50/80 border-emerald-200",
    blueprint: TABLE_STATUS_META.FREE.blueprint,
  },
};

export const STAFF_STATUS_META: Record<StaffStatus, StatusPresentation> = {
  ACTIVE: {
    label: "Active",
    shortLabel: "Active",
    tone: "success",
    icon: "shield-check",
    description: "Has workspace access.",
    badgeClass: "chip bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-600",
    tileClass: "bg-emerald-50/80 border-emerald-200",
    blueprint: TABLE_STATUS_META.FREE.blueprint,
  },
  PENDING: {
    label: "Pending review",
    shortLabel: "Pending",
    tone: "warning",
    icon: "clock",
    description: "Awaiting document verification.",
    badgeClass: "chip bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-300",
    dotClass: "bg-amber-600",
    tileClass: "bg-amber-50/90 border-amber-300",
    blueprint: TABLE_STATUS_META.PAYMENT_PENDING.blueprint,
  },
  INVITED: {
    label: "Invited",
    shortLabel: "Invited",
    tone: "info",
    icon: "clock",
    description: "Invitation sent.",
    badgeClass: "chip bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-200",
    dotClass: "bg-blue-600",
    tileClass: "bg-blue-50/80 border-blue-200",
    blueprint: TABLE_STATUS_META.BROWSING.blueprint,
  },
  SUSPENDED: {
    label: "Suspended",
    shortLabel: "Suspended",
    tone: "danger",
    icon: "user-minus",
    description: "Access temporarily revoked.",
    badgeClass: "chip bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
    dotClass: "bg-rose-700",
    tileClass: "bg-rose-50/80 border-rose-200",
    blueprint: TABLE_STATUS_META.OCCUPIED.blueprint,
  },
  REJECTED: {
    label: "Rejected",
    shortLabel: "Rejected",
    tone: "muted",
    icon: "x-circle",
    description: "Application rejected.",
    badgeClass: "chip bg-gray-100 text-gray-700 ring-1 ring-inset ring-gray-300",
    dotClass: "bg-gray-500",
    tileClass: "bg-gray-100 border-gray-300",
    blueprint: TABLE_STATUS_META.OUT_OF_SERVICE.blueprint,
  },
};
