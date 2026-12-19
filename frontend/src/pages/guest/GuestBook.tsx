import { useState } from "react";
import { CalendarDays, Clock3, Users, Sparkles } from "lucide-react";
import { MobileShell } from "@/layouts/MobileShell";
import { useStore } from "@/store/useStore";

const TIMES = ["7:00 PM", "7:30 PM", "8:00 PM"];

export default function GuestBook() {
  const s = useStore();
  const [guests, setGuests] = useState(2);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("7:30 PM");

  const freeTables = s.tables.filter((t) => t.status === "FREE").length;

  return (
    <MobileShell tone="cream">
      <span className="chip-amber mt-5 inline-flex">COMING IN PHASE 3</span>
      <h1 className="mt-4 font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.02em]">
        Book a table
      </h1>
      <p className="mt-2 text-sm text-ink-500">
        Choose when you'd like to visit. We'll hold your table and confirm before you arrive.
      </p>

      <div className="mt-6 flex items-center justify-between rounded-2xl bg-white p-4 ring-1 ring-line/70">
        <span className="flex items-center gap-2 text-sm font-bold"><Users className="h-4 w-4 text-ink-400" /> Guests</span>
        <div className="flex items-center gap-4">
          <button className="text-xl font-bold text-ink-500" onClick={() => setGuests(Math.max(1, guests - 1))} aria-label="Fewer guests">−</button>
          <span className="w-16 text-center text-sm font-extrabold">{guests} guest{guests > 1 ? "s" : ""}</span>
          <button className="text-xl font-bold text-brand-700" onClick={() => setGuests(Math.min(8, guests + 1))} aria-label="More guests">+</button>
        </div>
      </div>

      <label className="mt-5 flex items-center gap-2 text-sm font-bold"><CalendarDays className="h-4 w-4 text-ink-400" /> Date</label>
      <input type="date" className="input mt-2 bg-white" value={date} onChange={(e) => setDate(e.target.value)} />

      <label className="mt-5 flex items-center gap-2 text-sm font-bold"><Clock3 className="h-4 w-4 text-ink-400" /> Time</label>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {TIMES.map((t) => (
          <button
            key={t}
            onClick={() => setTime(t)}
            aria-pressed={time === t}
            className={`rounded-2xl border-2 py-3 text-xs font-bold transition ${
              time === t ? "border-brand-500 bg-brand-50 text-brand-800" : "border-line bg-white text-ink-500"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-2xl bg-amber-50 p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-amber-700">
          <Sparkles className="h-4 w-4" /> Advance deposit
        </div>
        <div className="mt-1 text-xs text-ink-600">
          A small deposit may be needed to confirm your booking. The amount is shown before confirmation.
        </div>
      </div>

      <button className="mt-6 w-full rounded-full bg-cream-200 py-3.5 text-sm font-bold text-ink-400" disabled>
        Booking will be available soon
      </button>

      <p className="mt-3 text-xs leading-relaxed text-ink-500">
        Online reservations and deposits are a later release, not part of the first launch. You'll be able
        to review cancellation and refund rules before paying.
      </p>
      <p className="mt-4 pb-6 text-center text-[11px] text-ink-400">
        Meanwhile {freeTables} tables are ready for walk-ins at the restaurant.
      </p>
    </MobileShell>
  );
}
