import { productRequest } from "@/api/client";

export interface ReservationView {
  id: string;
  tableId: string;
  tableNumber: number;
  tableCapacity: number;
  tableSection: string | null;
  guestName: string;
  guestPhone: string;
  guestEmail: string | null;
  partySize: number;
  startAt: string;
  endAt: string;
  durationMinutes: number;
  status: "HELD" | "CONFIRMED" | "ARRIVED" | "COMPLETED" | "CANCELLED" | "NO_SHOW" | "EXPIRED";
  source: "PARTNER" | "STAFF" | "PHONE" | "WALK_IN" | "ONLINE";
  notes: string | null;
  depositPaise: number;
  holdExpiresAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  sessionId: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface ReservationSummary {
  date: string;
  timezone: string;
  total: number;
  upcoming: number;
  expectedSoon: number;
  arrived: number;
  completed: number;
  cancelled: number;
  noShow: number;
  held: number;
  totalSeatedCapacity: number;
  reservedSeatsForDay: number;
}

export interface AvailableTable {
  tableId: string;
  tableNumber: number;
  capacity: number;
  section: string | null;
}

export interface ReservationCreateRequest {
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  partySize: number;
  startAt: string;
  durationMinutes?: number;
  tableId?: string;
  section?: string;
  source?: string;
  notes?: string;
  confirmImmediately?: boolean;
}

export interface ReservationUpdateRequest {
  guestName?: string;
  guestPhone?: string;
  guestEmail?: string;
  partySize?: number;
  startAt?: string;
  durationMinutes?: number;
  tableId?: string;
  notes?: string;
}

export const reservationsApi = {
  summary: (date?: string) => {
    const qs = date ? `?date=${encodeURIComponent(date)}` : "";
    return productRequest<ReservationSummary>(`/api/reservations/summary${qs}`);
  },
  list: (params: { from?: string; to?: string; status?: string; tableId?: string; search?: string; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.from) q.set("from", params.from);
    if (params.to) q.set("to", params.to);
    if (params.status && params.status !== "ALL") q.set("status", params.status);
    if (params.tableId) q.set("tableId", params.tableId);
    if (params.search) q.set("search", params.search);
    if (params.limit) q.set("limit", String(params.limit));
    const qs = q.toString();
    return productRequest<ReservationView[]>(`/api/reservations${qs ? `?${qs}` : ""}`);
  },
  get: (id: string) => productRequest<ReservationView>(`/api/reservations/${encodeURIComponent(id)}`),
  availability: (params: { startAt: string; durationMinutes?: number; partySize: number; section?: string; excludeReservationId?: string }) => {
    const q = new URLSearchParams({
      startAt: params.startAt,
      partySize: String(params.partySize),
    });
    if (params.durationMinutes) q.set("durationMinutes", String(params.durationMinutes));
    if (params.section) q.set("section", params.section);
    if (params.excludeReservationId) q.set("excludeReservationId", params.excludeReservationId);
    return productRequest<AvailableTable[]>(`/api/reservations/availability?${q.toString()}`);
  },
  create: (body: ReservationCreateRequest) =>
    productRequest<ReservationView>("/api/reservations", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  update: (id: string, body: ReservationUpdateRequest) =>
    productRequest<ReservationView>(`/api/reservations/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  confirm: (id: string) =>
    productRequest<ReservationView>(`/api/reservations/${encodeURIComponent(id)}/confirm`, {
      method: "POST",
    }),
  seat: (id: string) =>
    productRequest<unknown>(`/api/reservations/${encodeURIComponent(id)}/seat`, {
      method: "POST",
    }),
  complete: (id: string) =>
    productRequest<ReservationView>(`/api/reservations/${encodeURIComponent(id)}/complete`, {
      method: "POST",
    }),
  noShow: (id: string) =>
    productRequest<ReservationView>(`/api/reservations/${encodeURIComponent(id)}/no-show`, {
      method: "POST",
    }),
  cancel: (id: string, reason: string) =>
    productRequest<unknown>(`/api/reservations/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
};
