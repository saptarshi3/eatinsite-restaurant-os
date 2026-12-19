import "../recipely.css";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CameraOff,
  Compass,
  Keyboard,
  Moon,
  QrCode,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { RESTAURANT } from "@/data/seed";
import { useStore } from "@/store/useStore";
import { useQrStore } from "../state/qrStore";
import { resolveSession } from "../lib/session";
import { buttonClass } from "../components/ui";

type ScannerState =
  | "idle"
  | "requesting"
  | "scanning"
  | "denied"
  | "unavailable"
  | "invalid";

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

export default function QrEntryPage() {
  const navigate = useNavigate();
  const tables = useStore((s) => s.tables);
  const users = useStore((s) => s.users);
  const theme = useQrStore((s) => s.theme);
  const toggleTheme = useQrStore((s) => s.toggleTheme);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerState, setScannerState] = useState<ScannerState>("idle");
  const [manualCode, setManualCode] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => () => stopCamera(), []);

  const parseAndNavigate = (raw: string): boolean => {
    const trimmed = raw.trim();
    if (!trimmed) return false;
    const live = trimmed.match(/\/t\/([A-Za-z0-9_-]{20,128})(?:[/?#]|$)/);
    if (live) { stopCamera(); setScannerOpen(false); navigate(`/t/${live[1]}`); return true; }

    let slug = RESTAURANT.slug;
    let token = trimmed;

    // Support full QR URLs like https://.../qr/the-garden-table/T08
    const match = trimmed.match(/\/qr\/([^/?#]+)\/([^/?#]+)/i);
    if (match) {
      slug = match[1];
      token = match[2];
    }

    const res = resolveSession({
      restaurantSlug: slug,
      tableToken: token,
      tables,
      users,
      preview: true,
    });

    if (res.session) {
      stopCamera();
      setScannerOpen(false);
      navigate(`/qr/${res.session.restaurantSlug}/${res.session.tableToken}`);
      return true;
    }
    return false;
  };

  const startScanner = async () => {
    setScannerOpen(true);
    setScanError(null);
    setScannerState("requesting");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setScannerState("unavailable");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScannerState("scanning");

      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;

      if (DetectorCtor && videoRef.current) {
        const detector = new DetectorCtor({ formats: ["qr_code"] });
        const tick = async () => {
          if (!videoRef.current || !streamRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const raw = codes.find((c) => c.rawValue)?.rawValue;
            if (raw) {
              const ok = parseAndNavigate(raw);
              if (!ok) {
                setScannerState("invalid");
                setScanError(
                  "This QR code does not match a table at The Garden Table."
                );
                stopCamera();
                return;
              }
              return;
            }
          } catch {
            // Continue scanning on transient frame errors.
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setScannerState("denied");
      } else {
        setScannerState("unavailable");
      }
    }
  };

  const handleCloseScanner = () => {
    stopCamera();
    setScannerOpen(false);
    setScannerState("idle");
    setScanError(null);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    if (!manualCode.trim()) {
      setManualError("Enter your table code (for example, T08).");
      return;
    }
    const ok = parseAndNavigate(manualCode);
    if (!ok) {
      setManualError(
        "We couldn't find that table code. Check the card on your table or try T08."
      );
    }
  };

  const handleDemoBypass = () => {
    stopCamera();
    navigate(`/qr/${RESTAURANT.slug}/T08?preview=1&demo=1`);
  };

  return (
    <div
      className="qt-app min-h-screen flex flex-col"
      data-theme={theme}
    >
      <header className="sticky top-0 z-30 border-b border-qt-line bg-qt-bg/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-qt-primary font-editorial text-lg font-medium text-qt-primary-fg">
              GT
            </span>
            <div>
              <span className="block font-editorial text-lg leading-none text-qt-ink">
                {RESTAURANT.name}
              </span>
              <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-qt-muted">
                {RESTAURANT.branch} · {RESTAURANT.city}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="qt-iconbtn"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.6} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.6} />
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1100px] flex-1 items-center px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid w-full gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left: Editorial Intro & Primary Actions */}
          <div className="space-y-6 lg:col-span-6">
            <div className="space-y-3">
              <p className="qt-eyebrow qt-eyebrow-accent">
                Table-side Ordering
              </p>
              <h1 className="qt-display text-4xl leading-[1.06] text-qt-ink sm:text-5xl">
                Order directly from your table
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-qt-muted sm:text-base">
                {RESTAURANT.tagline} Scan the QR card on your table to browse
                the kitchen menu, customise dishes, and settle your bill at your
                own pace.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={startScanner}
                className={buttonClass("primary", { className: "w-full sm:w-auto sm:min-w-[240px]" })}
              >
                <QrCode className="h-4 w-4" strokeWidth={1.8} />
                <span>Scan Table QR</span>
              </button>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={handleDemoBypass}
                  className={buttonClass("outline", {
                    className: "w-full sm:w-auto sm:min-w-[240px]",
                  })}
                >
                  <Compass className="h-4 w-4 text-qt-accent" strokeWidth={1.8} />
                  <span>Explore Demo Menu</span>
                </button>
                <span className="text-xs text-qt-muted">
                  Preview the full ordering flow without scanning a table.
                </span>
              </div>
            </div>

            {/* Manual Table Code Entry */}
            <form
              onSubmit={handleManualSubmit}
              className="border border-qt-line bg-qt-surface p-4 sm:p-5"
            >
              <label
                htmlFor="manual-table-code"
                className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-qt-ink"
              >
                <Keyboard className="h-3.5 w-3.5 text-qt-accent" strokeWidth={1.7} />
                Or enter your table code
              </label>
              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="manual-table-code"
                  type="text"
                  value={manualCode}
                  onChange={(e) => {
                    setManualCode(e.target.value);
                    if (manualError) setManualError(null);
                  }}
                  placeholder="e.g. T08"
                  className="qt-field flex-1"
                />
                <button
                  type="submit"
                  className={buttonClass("ghost", { className: "border border-qt-line sm:px-5" })}
                >
                  <span>Continue</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
              </div>
              {manualError ? (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-qt-danger">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{manualError}</span>
                </p>
              ) : (
                <p className="mt-2 text-xs text-qt-muted">
                  Find the code (T01 – T24) printed beneath your table QR card.
                </p>
              )}
            </form>
          </div>

          {/* Right: Dining Room Card & How It Works */}
          <div className="lg:col-span-6">
            <div className="border border-qt-line bg-qt-surface p-4 sm:p-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-qt-surface2">
                <img
                  src="/images/restaurant/dining-room.webp"
                  alt="The Garden Table dining room in Ballygunge, Kolkata"
                  className="qt-photo h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/80">
                    {RESTAURANT.address}
                  </p>
                  <p className="mt-1 font-editorial text-2xl">
                    Kitchen {RESTAURANT.kitchenOpens} – {RESTAURANT.kitchenCloses}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="border border-qt-line/80 bg-qt-soft p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-qt-accent">
                    01 · Scan
                  </p>
                  <p className="mt-1 text-xs font-medium text-qt-ink">
                    Open your table session in one tap — no app download.
                  </p>
                </div>
                <div className="border border-qt-line/80 bg-qt-soft p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-qt-accent">
                    02 · Customise
                  </p>
                  <p className="mt-1 text-xs font-medium text-qt-ink">
                    Choose portions, spice levels, and add-ons for your table.
                  </p>
                </div>
                <div className="border border-qt-line/80 bg-qt-soft p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-qt-accent">
                    03 · Track & Settle
                  </p>
                  <p className="mt-1 text-xs font-medium text-qt-ink">
                    Follow live kitchen progress and request your bill anytime.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Interactive QR Scanner Modal */}
      {scannerOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <div
            className="qt-backdrop fixed inset-0"
            onClick={handleCloseScanner}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Scan table QR code"
            className="qt-sheet relative z-10 w-full max-w-md border border-qt-line bg-qt-surface p-5 shadow-qt-lift sm:p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-qt-line pb-3.5">
              <div>
                <p className="qt-eyebrow qt-eyebrow-accent">Camera Scanner</p>
                <h2 className="mt-1 font-editorial text-2xl text-qt-ink">
                  Scan your table QR
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCloseScanner}
                aria-label="Close scanner"
                className="qt-iconbtn"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              {scannerState === "requesting" && (
                <div className="flex aspect-square flex-col items-center justify-center border border-qt-line bg-qt-soft p-6 text-center">
                  <Camera className="h-8 w-8 animate-pulse text-qt-accent" />
                  <p className="mt-3 text-sm font-semibold text-qt-ink">
                    Requesting camera access…
                  </p>
                  <p className="mt-1 text-xs text-qt-muted">
                    Allow camera permission in your browser to scan the table
                    code.
                  </p>
                </div>
              )}

              {scannerState === "scanning" && (
                <div className="space-y-3">
                  <div className="relative aspect-square overflow-hidden border border-qt-line bg-black">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-8 border-2 border-white/80" />
                  </div>
                  <p className="text-center text-xs text-qt-muted">
                    Point your camera at the QR code on your table.
                  </p>
                </div>
              )}

              {(scannerState === "denied" ||
                scannerState === "unavailable" ||
                scannerState === "invalid") && (
                <div className="border border-qt-line bg-qt-soft p-5 text-center">
                  <CameraOff className="mx-auto h-8 w-8 text-qt-danger" />
                  <p className="mt-3 text-sm font-semibold text-qt-ink">
                    {scannerState === "denied"
                      ? "Camera permission was denied"
                      : scannerState === "invalid"
                        ? "QR code not recognised"
                        : "Camera unavailable on this device"}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-qt-muted">
                    {scanError ??
                      (scannerState === "denied"
                        ? "Enable camera access in browser settings, or enter your table code manually below."
                        : "No usable camera feed was detected. Enter your table code manually or explore the demo menu.")}
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleCloseScanner}
                      className={buttonClass("outline", { block: true })}
                    >
                      Enter table code manually
                    </button>
                    <button
                      type="button"
                      onClick={handleDemoBypass}
                      className={buttonClass("primary", { block: true })}
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Explore Demo Menu</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
