import { useEffect, useRef, useState } from "react";import { captureCredential, clearCredential } from "@/utils/credentialHandoff";
import { Link } from "react-router-dom";
import { BadgeCheck, FileUp, Hourglass, ArrowLeft } from "lucide-react";
import { MobileShell } from "@/layouts/MobileShell";
import { BrandLogo } from "@/components/common/ui";
import { useStore } from "@/store/useStore";
import { RESTAURANT } from "@/data/seed";
import { api, must } from "@/api/client";

type Step = "phone" | "otp" | "details" | "pending";

export default function WaiterOnboarding() {
  const s = useStore();
  const [step, setStep] = useState<Step>("phone");
  const [invite, setInvite] = useState(() => captureCredential("code") ?? "");  useEffect(() => { clearCredential("code"); }, []);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [doc, setDoc] = useState<File | null>(null);
  const [password, setPassword] = useState(""); const [confirmation, setConfirmation] = useState("");
  const [proof, setProof] = useState(""); const [busy, setBusy] = useState(false); const [captcha, setCaptcha] = useState("");
  const captchaHost = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (import.meta.env.DEV) { setCaptcha("development-only"); return; }
    if (step !== "phone" || !captchaHost.current) return;
    let widget: string | undefined;
    const render = () => { if (window.turnstile && captchaHost.current && import.meta.env.VITE_TURNSTILE_SITE_KEY) widget = window.turnstile.render(captchaHost.current, { sitekey: import.meta.env.VITE_TURNSTILE_SITE_KEY, callback: setCaptcha, "expired-callback": () => setCaptcha("") }); };
    let script = document.getElementById("turnstile-script") as HTMLScriptElement | null;
    if (!script) { script = document.createElement("script"); script.id = "turnstile-script"; script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; document.head.appendChild(script); }
    script.addEventListener("load", render); render();
    return () => { script?.removeEventListener("load", render); if (widget) window.turnstile?.remove(widget); };
  }, [step]);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");

  const sendOtp = async () => { setBusy(true); setError(""); try { await api.otpSend({ phone, inviteCode: invite, captcha }); setStep("otp"); } catch (e) { setError(e instanceof Error ? e.message : "Verification unavailable"); } finally { setBusy(false); } };
  const verify = async () => { setBusy(true); setError(""); try { const result = await api.otpVerify({ phone, inviteCode: invite, otp }); setProof(must(result.registrationToken)); setStep("details"); } catch (e) { setError(e instanceof Error ? e.message : "Verification failed"); } finally { setBusy(false); } };
  const register = async () => { setBusy(true); setError(""); try { if (!doc) throw new Error("Choose an ID document"); await api.register(proof, { fullName: name, email, phone, password, confirmPassword: confirmation, inviteCode: invite, document: doc }); clearCredential("code"); setInvite(""); setStep("pending"); } catch (e) { setError(e instanceof Error ? e.message : "Registration failed"); } finally { setBusy(false); } };

  const back = () => {
    setError("");
    if (step === "otp") setStep("phone");
    else if (step === "details") setStep("otp");
  };

  return (
    <MobileShell tone="cream">
      <div className="flex items-center justify-between pt-5">
        <BrandLogo subtitle="TEAM ACCESS" />
        {step !== "pending" && (
          <button
            onClick={back}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink-700"
          >
            {step === "phone" ? <Link to={import.meta.env.DEV ? "/demo" : "/login"} className="inline-flex min-h-[44px] items-center gap-1"><ArrowLeft className="h-3.5 w-3.5" /> {import.meta.env.DEV ? "Back" : "Sign in"}</Link> : "Back"}
          </button>
        )}
      </div>

      {step === "phone" && (
        <div className="pb-6 pt-8">
          <div className="eyebrow">Join your team</div>
          <h1 className="mt-1 text-[30px] font-extrabold leading-tight tracking-[-0.02em]">Start your shift with eatinsite</h1>
          <p className="mt-2 text-sm text-ink-500">Register with the invite link shared by your restaurant.</p>

          <label className="mt-7 block field-label">Restaurant invite code</label>
          <input className="input mt-2" value={invite} onChange={(e) => setInvite(e.target.value)} placeholder="Enter your invite code" />

          <label className="mt-4 block field-label">Your mobile number</label>
          <input className="input mt-2" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" inputMode="tel" />

          {error && <p className="mt-2 text-xs font-semibold text-coral-600">{error}</p>}

          <div ref={captchaHost} className="mt-4" />
          <button disabled={busy || !captcha} className="btn-primary mt-5 w-full py-3.5" onClick={() => void sendOtp()}>
            Send verification code
          </button>
          {import.meta.env.DEV && (<p className="mt-3 text-center text-xs text-ink-500">Development OTP — no SMS is sent. Use {RESTAURANT.demoOtp}.</p>)}
        </div>
      )}

      {step === "otp" && (
        <div className="pb-6 pt-8">
          <div className="eyebrow">Verification</div>
          <h1 className="mt-1 text-[30px] font-extrabold leading-tight tracking-[-0.02em]">Verify your number</h1>
          <p className="mt-2 text-sm text-ink-500">
            Enter the six-digit code delivered for {phone}.
          </p>
          <input
            className="input mt-6 text-center text-2xl font-extrabold tracking-[0.5em]"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="••••"
            inputMode="numeric"
          />
          {error && <p className="mt-2 text-xs font-semibold text-coral-600">{error}</p>}
          <button className="btn-primary mt-5 w-full py-3.5" disabled={busy} onClick={() => void verify()}>Verify</button>
        </div>
      )}

      {step === "details" && (
        <div className="pb-6 pt-8">
          <div className="eyebrow">Almost there</div>
          <h1 className="mt-1 text-[30px] font-extrabold leading-tight tracking-[-0.02em]">A few details</h1>

          <label className="mt-6 block field-label">Full name</label>
          <input className="input mt-2" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />

          <label className="mt-4 block field-label">Email address</label>
          <input className="input mt-2" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" inputMode="email" />

          <label className="mt-4 block field-label">Password<input className="input mt-2" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
          <label className="mt-4 block field-label">Confirm password<input className="input mt-2" type="password" autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label>
          <label className="mt-4 block rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm font-bold text-blue-700"><FileUp className="mb-2 h-4 w-4" />Upload your ID document<input className="mt-2 block w-full text-xs" type="file" accept="application/pdf,image/jpeg,image/png" onChange={e => setDoc(e.target.files?.[0] ?? null)} /><span className="mt-2 block text-xs">PDF, JPEG or PNG · up to 5 MB · private administrator review</span></label>
          {error && <p role="alert" className="mt-3 text-sm text-coral-700">{error}</p>}
          <button className="btn-primary mt-5 w-full py-3.5" disabled={busy || !name || !email || !doc || !password || !confirmation} onClick={() => void register()}>{busy ? "Submitting…" : "Submit for approval"}</button>
          <p className="mt-3 text-center text-[11px] text-ink-400">
            Your account becomes active after your admin approves it.
          </p>
        </div>
      )}

      {step === "pending" && (
        <div className="flex flex-col items-center pb-6 pt-14 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <Hourglass className="h-8 w-8" />
          </div>
          <h1 className="mt-6 text-[28px] font-extrabold tracking-[-0.02em]">Application pending</h1>
          <p className="mt-3 text-sm text-ink-500">
            Thanks{name ? ` ${name.split(" ")[0]}` : ""}! The owner has been notified. Your access becomes
            active once your registration is approved.
          </p>
          <div className="mt-6 w-full divide-y divide-line/70 rounded-2xl bg-white px-4 text-left text-sm ring-1 ring-line/70">
            <div className="flex justify-between gap-3 py-3"><span className="text-ink-500">Restaurant</span><span className="font-semibold">Your invitation restaurant</span></div>
            <div className="flex justify-between gap-3 py-3"><span className="text-ink-500">Phone</span><span className="font-semibold">{phone}</span></div>
            <div className="flex justify-between gap-3 py-3"><span className="text-ink-500">Status</span><span className="chip-amber">PENDING</span></div>
          </div>
          <Link to="/login" className="btn-dark mt-4 w-full justify-center">
            <BadgeCheck className="h-4 w-4" /> Sign in after approval
          </Link>
          <Link to={import.meta.env.DEV ? "/demo" : "/login"} className="btn-outline mt-2 min-h-[44px] w-full">{import.meta.env.DEV ? "Back to workspace selector" : "Return to sign in"}</Link>
        </div>
      )}
    </MobileShell>
  );
}

declare global { interface Window { turnstile?: { render: (element: HTMLElement, options: { sitekey: string; callback: (token: string) => void; "expired-callback": () => void }) => string; remove: (id: string) => void; }; } }
