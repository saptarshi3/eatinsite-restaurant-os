import "../mobile-menu.css";
import "../recipely.css";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  BellRing,
  CalendarClock,
  Check,
  Compass,
  ConciergeBell,
  Droplets,
  ReceiptText,
  ShoppingBag,
  Sun,
  Utensils,
  UtensilsCrossed,
  WifiOff,
} from "lucide-react";
import type { QrSession } from "../types";
import { qrPath, formatTableLabel } from "../lib/session";
import { money0, summarizeCart } from "../lib/pricing";
import { useQrData } from "../lib/useQrData";
import { useQrStore, syncQrStoresAcrossTabs } from "../state/qrStore";
import { ORDER_LABEL } from "@/utils/format";
import { ToastStack, buttonClass } from "./ui";
import {
  RecipelyBottomNav,
  RecipelyBottomSheet,
  RecipelyMobileFrame,
} from "./RecipelyUI";
import { RESTAURANT } from "@/data/seed";

export default function QrShell({
  session,
  children,
}: {
  session: QrSession;
  children: ReactNode;
}) {
  const notify = useQrStore((s) => s.notify);
  const {
    cart: cartLines,
    orders,
    pendingBill: bill,
    requestBill: requestTableBill,
    createServiceRequest,
  } = useQrData(session);
  const location = useLocation();
  const navigate = useNavigate();
  const [serviceOpen, setServiceOpen] = useState(false);
  const [serviceMessage, setServiceMessage] = useState("");
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const summary = useMemo(() => summarizeCart(cartLines), [cartLines]);
  const isDishDetail = /\/menu\/[^/]+$/.test(location.pathname);
  const isFocusMode =
    isDishDetail ||
    location.pathname.endsWith("/cart") ||
    location.pathname.endsWith("/checkout") ||
    location.pathname.endsWith("/pay") ||
    location.pathname.includes("/pay/") ||
    location.pathname.endsWith("/confirmed");
  const showCartBar = summary.count > 0 && !isFocusMode;

  const latestOrder = useMemo(
    () =>
      [...orders]
        .filter((o) => o.tableId === session.tableToken)
        .sort((a, b) => b.receivedAt - a.receivedAt)[0],
    [orders, session.tableToken]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  useEffect(() => {
    const stop = syncQrStoresAcrossTabs();
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      stop();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const sendRequest = (
    type: "WAITER_CALL" | "CUTLERY" | "WATER" | "BILL",
    message: string
  ) => {
    if (type === "BILL") {
      const requested = requestTableBill();
      setServiceOpen(false);
      if (requested || bill) {
        navigate(qrPath(session, "bill"));
      } else {
        notify("Add something to the table before asking for the bill.", "error");
      }
      return;
    }
    if (session.demo) {
      notify("Demo mode — floor team requests are simulated locally.", "default");
      setServiceOpen(false);
      return;
    }
    createServiceRequest(
      type,
      serviceMessage.trim() ? `${message}: ${serviceMessage.trim()}` : message
    );
    setServiceMessage("");
    notify("Sent to the floor team. Someone will be with you shortly.", "success");
    setServiceOpen(false);
  };

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

  return (
    <div className="qt-app qt-mobile" data-theme="light">
      <RecipelyMobileFrame className={isFocusMode ? "pb-10" : "pb-28"}>
        <a
          href="#qt-main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[100] focus:rounded-xl focus:bg-[#042628] focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>

        {!isDishDetail && (
          <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md">
            <div className="flex items-center justify-between gap-3 px-6 py-4">
              <Link
                to={qrPath(session)}
                className="min-w-0 flex-1"
                aria-label={`${RESTAURANT.name} — welcome`}
              >
                <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[#748189]">
                  <Sun className="h-3.5 w-3.5 text-[#70B9BE]" />
                  {greeting}
                </p>
                <p className="mt-0.5 truncate text-[20px] font-extrabold tracking-[-0.025em] text-[#0A2533]">
                  {RESTAURANT.name} · {formatTableLabel(session.tableToken)}
                </p>
              </Link>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setServiceOpen(true)}
                  aria-label="Call a waiter or request something"
                  className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F1F5F5] text-[#0A2533] transition hover:bg-[#E6EBF2]"
                >
                  <ConciergeBell className="h-5 w-5" />
                </button>
                <Link
                  to={qrPath(session, "cart")}
                  aria-label={`Open cart, ${summary.count} items`}
                  className="relative flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F1F5F5] text-[#0A2533] transition hover:bg-[#E6EBF2]"
                >
                  <ShoppingBag className="h-5 w-5" />
                  {summary.count > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#042628] px-1 text-[9px] font-bold text-white">
                      {summary.count}
                    </span>
                  )}
                </Link>
              </div>
            </div>

            {session.demo && (
              <div className="mx-6 mb-2 flex items-center justify-between gap-2 rounded-[12px] bg-[#F3F8F8] px-3.5 py-2 text-[11px] font-semibold text-[#0A2533]">
                <span className="flex items-center gap-1.5 truncate">
                  <Compass className="h-3.5 w-3.5 shrink-0 text-[#70B9BE]" />
                  <span className="truncate">
                    Demo · {formatTableLabel(session.tableToken)}
                  </span>
                </span>
                <Link
                  to="/qr"
                  className="shrink-0 font-bold text-[#70B9BE] underline underline-offset-2"
                >
                  Scan QR
                </Link>
              </div>
            )}

            {!isOnline && (
              <div className="mx-6 mb-2 flex items-center gap-2 rounded-[12px] bg-[#FDECEC] px-3.5 py-2 text-[11px] font-semibold text-[#C4454D]">
                <WifiOff className="h-3.5 w-3.5 shrink-0" />
                <span>You are offline. Menu browsing still works.</span>
              </div>
            )}

            {(!session.isOpen || !session.canOrder) && !session.demo && (
              <div className="mx-6 mb-2 flex items-center gap-2 rounded-[12px] bg-[#F1F5F5] px-3.5 py-2 text-[11px] font-semibold text-[#748189]">
                <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#70B9BE]" />
                <span>
                  {!session.isOpen
                    ? `Preview mode — kitchen opens at ${RESTAURANT.kitchenOpens}.`
                    : "This table is being reset. View your order or receipt."}
                </span>
              </div>
            )}

            {latestOrder && !isFocusMode && !location.pathname.includes("/order/") && (
              <div className="mx-6 mb-2 flex items-center justify-between gap-2 rounded-[12px] bg-[#EAF6F6] px-3.5 py-2 text-[12px]">
                <span className="flex items-center gap-2 truncate font-semibold text-[#0A2533]">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#70B9BE]" />
                  <span className="truncate">
                    Order #{latestOrder.id} · {ORDER_LABEL[latestOrder.status]}
                  </span>
                </span>
                <Link
                  to={qrPath(session, `order/${latestOrder.id}`)}
                  className="shrink-0 font-bold text-[#042628] underline underline-offset-2"
                >
                  Track
                </Link>
              </div>
            )}
          </header>
        )}

        <main
          id="qt-main"
          className={
            isDishDetail
              ? "qt-dish-sheet flex-1"
              : location.pathname.endsWith("/cart")
              ? "qt-cart-sheet flex-1"
              : "flex-1"
          }
        >
          {children}
        </main>

        {showCartBar && (
          <div className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 px-6">
            <div className="flex items-center justify-between gap-3 rounded-[18px] bg-[#042628] px-4 py-3 text-white shadow-[0_10px_28px_rgba(4,38,40,0.28)]">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-white/75">
                  {summary.count} item{summary.count === 1 ? "" : "s"} in cart
                </p>
                <p className="text-[15px] font-extrabold">
                  {money0(summary.total)}{" "}
                  <span className="text-[11px] font-normal text-white/70">
                    incl. GST
                  </span>
                </p>
              </div>
              <Link
                to={qrPath(session, "cart")}
                className="rounded-[12px] bg-[#70B9BE] px-4 py-2 text-[13px] font-extrabold text-white transition hover:bg-[#5CA8AD]"
              >
                View Cart
              </Link>
            </div>
          </div>
        )}

        {!isFocusMode && (
          <RecipelyBottomNav
            leftItems={[
              {
                key: "menu",
                label: "Menu",
                icon: <UtensilsCrossed className="h-5 w-5" />,
                active:
                  location.pathname.includes("/menu") ||
                  location.pathname.endsWith(`/${session.tableToken}`),
                href: qrPath(session, "menu"),
              },
              {
                key: "orders",
                label: "Order",
                icon: <ShoppingBag className="h-5 w-5" />,
                active:
                  location.pathname.endsWith("/orders") ||
                  location.pathname.includes("/order/"),
                href: qrPath(session, "orders"),
              },
            ]}
            centerAction={{
              label: "Open cart",
              icon: <ShoppingBag className="h-6 w-6" />,
              badge: summary.count,
              onClick: () => navigate(qrPath(session, "cart")),
            }}
            rightItems={[
              {
                key: "bill",
                label: "Bill",
                icon: <ReceiptText className="h-5 w-5" />,
                active:
                  location.pathname.endsWith("/bill") ||
                  location.pathname.includes("/pay"),
                href: qrPath(session, "bill"),
              },
              {
                key: "rewards",
                label: "Circle",
                icon: <Award className="h-5 w-5" />,
                active: location.pathname.endsWith("/rewards"),
                href: qrPath(session, "rewards"),
              },
            ]}
            renderLink={(item, className, content) => (
              <Link
                key={item.key}
                to={item.href!}
                aria-current={item.active ? "page" : undefined}
                className={className}
              >
                {content}
              </Link>
            )}
          />
        )}

        <RecipelyBottomSheet
          open={serviceOpen}
          onClose={() => setServiceOpen(false)}
          title="How can we help?"
          subtitle={`${formatTableLabel(session.tableToken)} · ${session.waiterName} is looking after you`}
        >
          <div className="space-y-2.5">
            <ServiceButton
              icon={<ConciergeBell className="h-4 w-4" />}
              title="Call a waiter"
              body="Someone will come to your table."
              onClick={() => sendRequest("WAITER_CALL", "Guest called for help")}
            />
            <ServiceButton
              icon={<Utensils className="h-4 w-4" />}
              title="Extra cutlery"
              body="Forks, knives, spoons or napkins."
              onClick={() => sendRequest("CUTLERY", "Guest asked for extra cutlery")}
            />
            <ServiceButton
              icon={<Droplets className="h-4 w-4" />}
              title="Water"
              body="Still or sparkling, for the table."
              onClick={() => sendRequest("WATER", "Guest asked for water")}
            />
            <ServiceButton
              icon={<ReceiptText className="h-4 w-4" />}
              title="Ask for the bill"
              body={
                bill?.status === "PAID"
                  ? "Your bill is already settled."
                  : "We'll bring the bill to your table."
              }
              onClick={() => sendRequest("BILL", "Guest asked for the bill")}
              disabled={bill?.status === "PAID"}
            />
          </div>

          <label className="mt-4 block text-[13px] font-bold text-[#0A2533]">
            Message (optional)
            <textarea
              className="recipely-input mt-1.5 min-h-[78px] resize-none"
              maxLength={200}
              placeholder="Optional note for your waiter…"
              value={serviceMessage}
              onChange={(e) => setServiceMessage(e.target.value)}
            />
          </label>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-[16px] bg-[#F4F8F8] p-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#97A2B0]">
                Current Bill
              </p>
              <p className="mt-0.5 text-[18px] font-extrabold text-[#0A2533]">
                {bill ? money0(bill.total) : "Not requested"}
              </p>
            </div>
            <Link
              to={qrPath(session, "bill")}
              className={buttonClass("primary", { size: "sm" })}
              onClick={() => setServiceOpen(false)}
            >
              {bill ? "View Bill" : "Open Bill"}
            </Link>
          </div>
        </RecipelyBottomSheet>

        <ToastStack />
      </RecipelyMobileFrame>
    </div>
  );
}

function ServiceButton({
  icon,
  title,
  body,
  onClick,
  disabled,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center gap-3.5 rounded-[16px] bg-[#F7FAFA] p-3.5 text-left transition hover:bg-[#EAF6F6] disabled:cursor-not-allowed disabled:opacity-45"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white text-[#042628] shadow-sm">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-bold text-[#0A2533]">{title}</span>
        <span className="mt-0.5 block text-[12px] text-[#748189]">{body}</span>
      </span>
      {disabled ? (
        <Check className="h-4 w-4 text-[#2F7D4F]" />
      ) : (
        <BellRing className="h-4 w-4 text-[#70B9BE]" />
      )}
    </button>
  );
}
