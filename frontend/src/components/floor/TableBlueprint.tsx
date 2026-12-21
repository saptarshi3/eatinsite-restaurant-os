import { Users } from "lucide-react";
import type { DiningTable, TableStatus } from "@/types";
import { rupee } from "@/utils/format";
import { TABLE_STATUS_META } from "@/utils/status";

/**
 * Derived directly from the single authoritative TABLE_STATUS_META in @/utils/status.
 * Ensures Seated (rose #BE123C) and Bill due (amber #B45309) match every other screen.
 */
export const TABLE_BLUEPRINT_STYLE: Record<
  TableStatus,
  {
    bg: string;
    border: string;
    ink: string;
    chairFill: string;
    chairStroke: string;
    badgeBg: string;
    badgeInk: string;
    label: string;
  }
> = {
  FREE: {
    ...TABLE_STATUS_META.FREE.blueprint,
    badgeBg: TABLE_STATUS_META.FREE.blueprint.bg,
    badgeInk: TABLE_STATUS_META.FREE.blueprint.ink,
    label: TABLE_STATUS_META.FREE.label,
  },
  RESERVED: {
    ...TABLE_STATUS_META.RESERVED.blueprint,
    badgeBg: TABLE_STATUS_META.RESERVED.blueprint.bg,
    badgeInk: TABLE_STATUS_META.RESERVED.blueprint.ink,
    label: TABLE_STATUS_META.RESERVED.label,
  },
  OCCUPIED: {
    ...TABLE_STATUS_META.OCCUPIED.blueprint,
    badgeBg: TABLE_STATUS_META.OCCUPIED.blueprint.bg,
    badgeInk: TABLE_STATUS_META.OCCUPIED.blueprint.ink,
    label: TABLE_STATUS_META.OCCUPIED.label,
  },
  BROWSING: {
    ...TABLE_STATUS_META.BROWSING.blueprint,
    badgeBg: TABLE_STATUS_META.BROWSING.blueprint.bg,
    badgeInk: TABLE_STATUS_META.BROWSING.blueprint.ink,
    label: TABLE_STATUS_META.BROWSING.label,
  },
  PAYMENT_PENDING: {
    ...TABLE_STATUS_META.PAYMENT_PENDING.blueprint,
    badgeBg: TABLE_STATUS_META.PAYMENT_PENDING.blueprint.bg,
    badgeInk: TABLE_STATUS_META.PAYMENT_PENDING.blueprint.ink,
    label: TABLE_STATUS_META.PAYMENT_PENDING.label,
  },
  NEEDS_CLEANING: {
    ...TABLE_STATUS_META.NEEDS_CLEANING.blueprint,
    badgeBg: TABLE_STATUS_META.NEEDS_CLEANING.blueprint.bg,
    badgeInk: TABLE_STATUS_META.NEEDS_CLEANING.blueprint.ink,
    label: TABLE_STATUS_META.NEEDS_CLEANING.label,
  },
  OUT_OF_SERVICE: {
    ...TABLE_STATUS_META.OUT_OF_SERVICE.blueprint,
    badgeBg: TABLE_STATUS_META.OUT_OF_SERVICE.blueprint.bg,
    badgeInk: TABLE_STATUS_META.OUT_OF_SERVICE.blueprint.ink,
    label: TABLE_STATUS_META.OUT_OF_SERVICE.label,
  },
};

function ChairIcon({
  occupied,
  fill,
  stroke,
  rotation,
  compact,
}: {
  occupied: boolean;
  fill: string;
  stroke: string;
  rotation: 0 | 90 | 180 | 270;
  compact: boolean;
}) {
  const w = compact ? 11 : 15;
  const h = compact ? 9 : 13;
  // Slightly swap container dims for side chairs so layout stays tight and balanced
  const boxW = rotation === 90 || rotation === 270 ? h : w;
  const boxH = rotation === 90 || rotation === 270 ? w : h;

  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center"
      style={{ width: boxW, height: boxH }}
    >
      <svg
        width={w}
        height={h}
        viewBox="0 0 20 16"
        style={{ transform: `rotate(${rotation}deg)` }}
        className="overflow-visible"
      >
        {/* Top-down dining chair backrest */}
        <path
          d="M3 4.5C3 2.567 4.567 1 6.5 1h7C15.433 1 17 2.567 17 4.5v1H3v-1Z"
          fill={occupied ? fill : "#FFFFFF"}
          stroke={occupied ? fill : stroke}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        {/* Cushion / seat */}
        <path
          d="M2.2 6.2h15.6l-1.1 7.3a1.4 1.4 0 0 1-1.38 1.2H4.68a1.4 1.4 0 0 1-1.38-1.2L2.2 6.2Z"
          fill={occupied ? fill : "#FFFFFF"}
          stroke={occupied ? fill : stroke}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/**
 * Distribute seats across top, bottom, left, right sides so 2, 4, 6, 8, 10+ seat tables
 * match natural restaurant floor geometry.
 */
function distributeSeats(seats: number): {
  top: number;
  bottom: number;
  left: number;
  right: number;
} {
  const safe = Math.max(2, Math.min(12, Math.round(seats || 4)));
  if (safe === 2) return { top: 0, bottom: 0, left: 1, right: 1 };
  if (safe === 3) return { top: 1, bottom: 0, left: 1, right: 1 };
  if (safe === 4) return { top: 1, bottom: 1, left: 1, right: 1 };
  const sideTotal = 2; // 1 left + 1 right
  const rem = safe - sideTotal;
  const top = Math.ceil(rem / 2);
  const bottom = Math.floor(rem / 2);
  return { top, bottom, left: 1, right: 1 };
}

export function TableBlueprint({
  table,
  selected,
  runningTotal,
  compact = false,
  onClick,
}: {
  table: DiningTable;
  selected: boolean;
  runningTotal: number;
  compact?: boolean;
  onClick: () => void;
}) {
  const style = TABLE_BLUEPRINT_STYLE[table.status];
  const dist = distributeSeats(table.seats);
  const totalSeats = dist.top + dist.bottom + dist.left + dist.right;

  // How many chairs appear filled (occupied) — never invent a count when unrecorded
  const partyRecorded = table.guests != null && table.guests > 0;
  const rawGuests =
    table.status === "FREE" || table.status === "OUT_OF_SERVICE"
      ? 0
      : table.status === "RESERVED"
        ? Math.min(table.guests ?? table.nextReservationPartySize ?? 0, totalSeats)
        : table.guests ?? 0;
  const filledCount = Math.max(0, Math.min(totalSeats, rawGuests));
  const seatLabel =
    table.status === "FREE" || table.status === "OUT_OF_SERVICE"
      ? `0/${table.seats}`
      : partyRecorded
        ? `${table.guests}/${table.seats}`
        : table.nextReservationPartySize != null && table.status === "RESERVED"
          ? `${table.nextReservationPartySize}/${table.seats}`
          : `?/${table.seats}`;

  // Assign occupied chairs top → bottom → left → right (mirrors clean host seating feel)
  let remaining = filledCount;
  const take = () => {
    if (remaining > 0) {
      remaining -= 1;
      return true;
    }
    return false;
  };

  const topChairs = Array.from({ length: dist.top }, take);
  const bottomChairs = Array.from({ length: dist.bottom }, take);
  const leftChairs = Array.from({ length: dist.left }, take);
  const rightChairs = Array.from({ length: dist.right }, take);

  // Tabletop dimensions scale cleanly by seat count and density mode
  const maxLongSide = Math.max(dist.top, dist.bottom);
  const isWide = maxLongSide >= 2;
  const tableWidth = compact
    ? isWide
      ? Math.min(110, 50 + maxLongSide * 20)
      : 54
    : isWide
      ? Math.min(168, 72 + maxLongSide * 26)
      : 78;
  const tableHeight = compact ? 38 : 64;

  const chairGap = compact ? 3 : 6;
  const label = table.label ?? table.id;
  const showBill =
    runningTotal > 0 &&
    (table.status === "OCCUPIED" || table.status === "PAYMENT_PENDING");

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={`${label}, ${style.label}, ${filledCount} of ${table.seats} seats${showBill ? `, ${rupee(runningTotal)}` : ""}`}
      className="group flex flex-col items-center justify-center rounded-xl p-1 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 active:scale-[0.98]"
    >
      {/* Top chairs */}
      <div
        className="flex items-center justify-center"
        style={{ gap: chairGap, marginBottom: compact ? 3 : 5, minHeight: compact ? 9 : 13 }}
      >
        {topChairs.map((occ, i) => (
          <ChairIcon
            key={`t-${i}`}
            occupied={occ}
            fill={style.chairFill}
            stroke={style.chairStroke}
            rotation={0}
            compact={compact}
          />
        ))}
      </div>

      {/* Middle row: left chair + tabletop + right chair */}
      <div className="flex items-center justify-center" style={{ gap: compact ? 3 : 5 }}>
        <div className="flex flex-col items-center justify-center" style={{ gap: chairGap }}>
          {leftChairs.map((occ, i) => (
            <ChairIcon
              key={`l-${i}`}
              occupied={occ}
              fill={style.chairFill}
              stroke={style.chairStroke}
              rotation={270}
              compact={compact}
            />
          ))}
        </div>

        {/* Rounded tabletop */}
        <div
          className={`flex flex-col items-center justify-center rounded-lg border transition-all ${
            selected
              ? "ring-2 ring-brand-600 ring-offset-2 ring-offset-white"
              : "group-hover:brightness-[0.97]"
          }`}
          style={{
            width: tableWidth,
            height: tableHeight,
            backgroundColor: style.bg,
            borderColor: selected ? "#1D4ED8" : style.border,
            color: style.ink,
          }}
        >
          <span
            className={`font-semibold leading-none tabular-nums ${
              compact ? "text-[11px]" : "text-[13px]"
            }`}
          >
            {label}
          </span>
          <span
            className={`mt-1 inline-flex items-center gap-0.5 leading-none tabular-nums opacity-90 ${
              compact ? "text-[9.5px]" : "text-[11px]"
            }`}
          >
            {showBill ? (
              <span className="font-semibold">{rupee(runningTotal)}</span>
            ) : (
              <>
                <Users className={compact ? "h-2.5 w-2.5" : "h-3 w-3"} strokeWidth={1.8} />
                <span>{seatLabel}</span>
              </>
            )}
          </span>
        </div>

        <div className="flex flex-col items-center justify-center" style={{ gap: chairGap }}>
          {rightChairs.map((occ, i) => (
            <ChairIcon
              key={`r-${i}`}
              occupied={occ}
              fill={style.chairFill}
              stroke={style.chairStroke}
              rotation={90}
              compact={compact}
            />
          ))}
        </div>
      </div>

      {/* Bottom chairs */}
      <div
        className="flex items-center justify-center"
        style={{ gap: chairGap, marginTop: compact ? 3 : 5, minHeight: compact ? 9 : 13 }}
      >
        {bottomChairs.map((occ, i) => (
          <ChairIcon
            key={`b-${i}`}
            occupied={occ}
            fill={style.chairFill}
            stroke={style.chairStroke}
            rotation={180}
            compact={compact}
          />
        ))}
      </div>
    </button>
  );
}
