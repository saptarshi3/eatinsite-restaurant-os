import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Clock3, Plus, SlidersHorizontal } from "lucide-react";
import type { MenuItem } from "@/types";
import type { QrSession } from "../types";
import { qrPath } from "../lib/session";
import { useQrData } from "../lib/useQrData";
import { useQrStore } from "../state/qrStore";
import { Price, SpiceMeter, VegMark, DishBadge } from "./ui";

const HUE: Record<MenuItem["hue"], [string, string]> = {
  green: ["#3C5A45", "#25382C"],
  amber: ["#A8773F", "#6B4A26"],
  blue: ["#3E5263", "#263440"],
  red: ["#7A2C35", "#4A1A20"],
  purple: ["#5A3D5C", "#382439"],
  orange: ["#A45832", "#66351E"],
};

export function DishImage({
  item,
  className = "",
  eager = false,
}: {
  item: MenuItem;
  className?: string;
  eager?: boolean;
}) {
  const [from, to] = HUE[item.hue];
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(145deg, ${from}, ${to})` }}
    >
      {item.image ? (
        <img
          src={item.image}
          alt={item.name}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="qt-photo h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.025]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center px-4 text-center">
          <span className="qt-display text-xl text-white/90">{item.name}</span>
        </div>
      )}
      {!item.available && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#1E1116]/62">
          <span className="border border-white/40 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
            Sold out
          </span>
        </div>
      )}
    </div>
  );
}

function priceRange(item: MenuItem): { min: number; max: number } {
  const prices = [
    item.price,
    ...item.variants.map((v) => (v.isFullPrice ? v.priceDelta : item.price + v.priceDelta)),
  ];
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

function useQuickAdd(session: QrSession, item: MenuItem) {
  const { addToCart } = useQrData(session);
  const notify = useQrStore((s) => s.notify);
  const navigate = useNavigate();
  const customisable = item.variants.length > 0 || item.addOns.length > 0;

  const add = () => {
    if (!item.available || !session.canOrder) return;
    if (customisable) {
      navigate(qrPath(session, `menu/${item.id}`));
      return;
    }
    addToCart({
      name: item.name,
      menuItemId: item.id,
      qty: 1,
      unitPrice: item.price,
      addOnIds: [],
      addOnLabels: [],
      addOnTotal: 0,
    });
    notify(`${item.name} added to the table's order`, "success");
  };

  return { add, customisable };
}

function MenuQuantity({item,session}:{item:MenuItem;session:QrSession}){
 const {cart,updateCartQty}=useQrData(session);const {add,customisable}=useQuickAdd(session,item);
 const lines=cart.filter(l=>l.menuItemId===item.id);const qty=lines.reduce((n,l)=>n+l.qty,0);
 return <div className="qt-quantity">{qty>0&&<><button aria-label={`Decrease ${item.name}`} disabled={!session.canOrder} onClick={()=>{const line=lines[lines.length-1];if(line)updateCartQty(line.id,-1);}}>−</button><output aria-label={`${item.name} quantity`}>{qty}</output></>}<button aria-label={customisable?`Choose options for ${item.name}`:`Add ${item.name} to the order`} disabled={!item.available||!session.canOrder} onClick={add}>{qty>0?"+":customisable?"Options":"Add +"}</button></div>;
}

export function DishRow({ item, session }: { item: MenuItem; session: QrSession }) {
  const { customisable } = useQuickAdd(session, item);
  const range = priceRange(item);
  const link = qrPath(session, `menu/${item.id}`);

  return (
    <article className="group relative flex gap-4 border border-qt-line bg-qt-surface p-4 transition duration-200 hover:border-qt-accent/60 hover:shadow-qt-soft sm:gap-5 sm:p-5">
      <Link
        to={link}
        className="relative block h-[108px] w-[108px] shrink-0 overflow-hidden border border-qt-line/50 sm:h-[128px] sm:w-[128px]"
        tabIndex={-1}
        aria-hidden="true"
      >
        <DishImage item={item} className="h-full w-full" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <VegMark diet={item.diet} />
            {item.badge && <DishBadge badge={item.badge} />}
          </div>
          <h3 className="mt-2">
            <Link
              to={link}
              className="qt-display text-[21px] leading-[1.1] text-qt-ink transition group-hover:text-qt-primary sm:text-[23px]"
            >
              {item.name}
            </Link>
          </h3>
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-qt-muted">
            {item.description}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-qt-line/70 pt-3">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] text-qt-muted">
            <span className="qt-money text-[14px] font-semibold text-qt-ink">
              {range.min < range.max ? "from " : ""}
              <Price value={range.min} />
            </span>
            <span className="h-3 w-px bg-qt-line" aria-hidden />
            <SpiceMeter level={item.spice} />
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3 w-3" aria-hidden />
              {item.prepMinutes} min
            </span>
          </div>

          <MenuQuantity item={item} session={session}/>
        </div>
      </div>
    </article>
  );
}

export function DishTile({ item, session }: { item: MenuItem; session: QrSession }) {
  const { customisable } = useQuickAdd(session, item);
  const range = priceRange(item);
  const link = qrPath(session, `menu/${item.id}`);

  return (
    <article className="group flex flex-col border border-qt-line bg-qt-surface transition duration-200 hover:border-qt-accent/50 hover:shadow-qt-soft">
      <Link to={link} className="relative block overflow-hidden" tabIndex={-1} aria-hidden="true">
        <DishImage item={item} className="aspect-[4/3] w-full" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {item.badge && <DishBadge badge={item.badge} />}
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2">
          <VegMark diet={item.diet} />
          <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-qt-muted">
            {item.category}
          </span>
        </div>
        <h3 className="mt-2">
          <Link to={link} className="qt-display text-[24px] leading-[1.05] text-qt-ink hover:text-qt-primary">
            {item.name}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 flex-1 text-[12px] leading-relaxed text-qt-muted">
          {item.description}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-qt-line pt-3">
          <div>
            <div className="qt-money text-[15px] font-semibold text-qt-ink">
              {range.min < range.max ? "from " : ""}
              <Price value={range.min} />
            </div>
            <div className="mt-1 flex items-center gap-2">
              <SpiceMeter level={item.spice} showLabel={false} />
              <span className="text-[9.5px] uppercase tracking-[0.1em] text-qt-muted">
                {item.prepMinutes} min
              </span>
            </div>
          </div>
          <MenuQuantity item={item} session={session}/>
        </div>
      </div>
    </article>
  );
}

export function PairingCard({ item, session }: { item: MenuItem; session: QrSession }) {
  return (
    <Link
      to={qrPath(session, `menu/${item.id}`)}
      className="group flex items-center gap-3 border border-qt-line bg-qt-surface p-2.5 transition hover:border-qt-accent/50 hover:bg-qt-soft"
    >
      <DishImage item={item} className="h-14 w-14 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[12.5px] font-semibold text-qt-ink">{item.name}</div>
        <div className="mt-0.5 qt-money text-[11px] text-qt-muted">
          <Price value={item.price} />
        </div>
      </div>
      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-qt-muted transition group-hover:text-qt-accent" />
    </Link>
  );
}
