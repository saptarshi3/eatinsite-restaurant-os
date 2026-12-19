import type { Bill, CartLine, MenuItem, OrderItem } from "@/types";
import { GST_RATE } from "@/utils/format";

export const QR_GST_RATE = GST_RATE;
export const PRICING_MODE = "demo" as const;

export const PRICING_DISCLOSURE =
  "Demo pricing: totals are calculated in this browser from the restaurant configuration, including 5% GST. In production the restaurant's pricing service returns the authoritative total before an order or bill is confirmed.";

export const BILL_DISCLOSURE =
  "Demo bill: generated locally from the restaurant configuration. It is not a tax invoice and no payment has moved in this build.";

export const money = (n: number): string =>
  "₹" +
  n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const money0 = (n: number): string =>
  "₹" + Math.round(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });

export const round2 = (n: number): number => Math.round(n * 100) / 100;

export function addOnTotalFor(item: MenuItem, addOnIds: string[]): number {
  return addOnIds.reduce((sum, id) => {
    const addOn = item.addOns.find((a) => a.id === id);
    return sum + (addOn?.price ?? 0);
  }, 0);
}

export function variantPriceFor(item: MenuItem, variantId?: string): number {
  if (!variantId) return item.price;
  const variant = item.variants.find((v) => v.id === variantId);
  if (!variant) return item.price;
  return variant.isFullPrice ? variant.priceDelta : item.price + variant.priceDelta;
}

export function lineUnitTotal(line: CartLine): number {
  return line.unitPrice + line.addOnTotal;
}

export function lineTotal(line: CartLine): number {
  return round2(lineUnitTotal(line) * line.qty);
}

export interface CartSummary {
  count: number;
  lineCount: number;
  subtotal: number;
  gst: number;
  total: number;
  gstRate: number;
}

export function summarizeCart(lines: CartLine[]): CartSummary {
  const subtotal = round2(lines.reduce((sum, l) => sum + lineUnitTotal(l) * l.qty, 0));
  const gst = round2(subtotal * QR_GST_RATE);
  return {
    count: lines.reduce((sum, l) => sum + l.qty, 0),
    lineCount: lines.length,
    subtotal,
    gst,
    total: round2(subtotal + gst),
    gstRate: QR_GST_RATE,
  };
}

export interface BillSummary {
  subtotal: number;
  discount: number;
  gst: number;
  gstRate: number;
  total: number;
}

export function summarizeOrderItems(items: OrderItem[]) {
  const subtotal = round2(
    items.reduce((sum, item) => sum + (item.unitPrice + (item.addOnTotal ?? 0)) * item.qty, 0)
  );
  const gst = round2(subtotal * QR_GST_RATE);
  return {
    count: items.reduce((sum, item) => sum + item.qty, 0),
    subtotal,
    gst,
    total: round2(subtotal + gst),
  };
}

export function summarizeBill(bill: Bill): BillSummary {
  const discount =
    bill.discount ?? (bill.discounts ?? []).reduce((sum, d) => sum + d.amount, 0);
  return {
    subtotal: bill.subtotal,
    discount,
    gst: bill.gst,
    gstRate: bill.gstRate ?? QR_GST_RATE,
    total: bill.total,
  };
}

export function orderStatusCopy(status: "NEW" | "PREPARING" | "READY" | "SERVED") {
  switch (status) {
    case "NEW":
      return { label: "Received", note: "The kitchen has your order." };
    case "PREPARING":
      return { label: "Being prepared", note: "Your dishes are on the fire now." };
    case "READY":
      return { label: "Ready to serve", note: "Plated and on its way to the table." };
    case "SERVED":
      return { label: "Served", note: "Everything is at the table. Enjoy." };
  }
}
