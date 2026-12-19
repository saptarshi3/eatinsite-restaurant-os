import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function RoomCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const share = `Join my TableFlow game: ${code}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(share);
      } else {
        const el = document.createElement("textarea");
        el.value = share;
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-3xl bg-ink-900 p-5 text-white">
      <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/50">Room code</div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <div className="flex gap-1.5" aria-label={`Room code ${code.split("").join(" ")}`}>
          {code.split("").map((char, index) => (
            <span
              key={`${char}-${index}`}
              className="flex h-10 w-8 items-center justify-center rounded-lg bg-white/10 font-display text-lg font-semibold tracking-wide sm:h-11 sm:w-9"
            >
              {char}
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={copy}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[11px] font-extrabold text-ink-900 transition active:scale-95"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-mint-700" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-3 text-[10px] leading-relaxed text-white/60">
        Open a new tab on this device, go to Table Games → Join with a code, and enter these six characters.
      </p>
    </div>
  );
}
