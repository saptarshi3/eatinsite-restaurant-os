import { Check } from "lucide-react";
import type { CustomerOrder } from "@/types";

function timeLabel(at?: number): string | null {
  if (!at) return null;
  return new Date(at).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function stepsFor(order: CustomerOrder) {
  const served = order.status === "SERVED";
  const activeIndex =
    order.status === "NEW"
      ? 0
      : order.status === "PREPARING"
      ? 2
      : order.status === "READY"
      ? 3
      : served
      ? 4
      : order.status === "ACCEPTED"
      ? 1
      : 0;
  return {
    activeIndex,
    steps: [
      {
        title: "Order received",
        copy: "Sent from your table to the pass.",
        at: order.receivedAt,
      },
      {
        title: "Accepted by the kitchen",
        copy: "The pass has picked it up.",
        at: order.startedAt,
      },
      {
        title: "Being prepared",
        copy: "Your dishes are on the fire now.",
        at: order.startedAt,
      },
      {
        title: "Ready to serve",
        copy: "Plated and on its way to the table.",
        at: order.readyAt,
      },
      {
        title: "Served",
        copy: "Everything is at the table. Enjoy.",
        at: order.servedAt,
      },
    ],
  };
}

export default function OrderTimeline({
  order,
  compact = false,
}: {
  order: CustomerOrder;
  compact?: boolean;
}) {
  const { activeIndex, steps } = stepsFor(order);
  return (
    <div className={compact ? "" : "rounded-[18px] bg-[#F4F8F8] p-4"}>
      <ol
        className={compact ? "space-y-3" : "space-y-0"}
        aria-label="Order progress"
      >
        {steps.map((step, index) => {
          const done = index < activeIndex;
          const active = index === activeIndex;
          const time = timeLabel(step.at);
          return (
            <li
              key={step.title}
              className={`relative flex gap-3.5 ${compact ? "" : "pb-5 last:pb-0"}`}
              aria-current={active ? "step" : undefined}
            >
              {!compact && index < steps.length - 1 && (
                <span
                  className={`absolute left-[11px] top-6 bottom-0 w-[2px] ${
                    done ? "bg-[#70B9BE]" : "bg-[#DCE6E8]"
                  }`}
                  aria-hidden
                />
              )}
              <span
                className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition ${
                  done
                    ? "bg-[#70B9BE] text-white"
                    : active
                    ? "bg-[#042628] text-white ring-4 ring-[#70B9BE]/25"
                    : "border-2 border-[#D4E0E2] bg-white text-[#97A2B0]"
                }`}
              >
                {done ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
                ) : (
                  <span aria-hidden>{index + 1}</span>
                )}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span
                    className={`text-[14px] ${
                      active
                        ? "font-extrabold text-[#042628]"
                        : done
                        ? "font-bold text-[#0A2533]"
                        : "font-medium text-[#97A2B0]"
                    }`}
                  >
                    {step.title}
                  </span>
                  {time && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#748189]">
                      {time}
                    </span>
                  )}
                </div>
                {!compact && (done || active) && (
                  <p className="mt-0.5 text-[12px] text-[#748189]">{step.copy}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
