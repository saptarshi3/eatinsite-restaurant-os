/**
 * Staff authentication screen handling sign-in (with optional 6-digit MFA code), forgot-password
 * reset requests, and fragment/query-captured password-setup links.
 *
 * Routes authenticated users to their role-specific home workspace (`KITCHEN`, `WAITER`, `CASHIER`,
 * or `OWNER`/`MANAGER` dashboard).
 */
import { useEffect, useState } from "react";

import { Link, useNavigate } from "react-router-dom";
import { captureCredential, clearCredential } from "@/utils/credentialHandoff";

import { ShieldCheck } from "lucide-react";

import { BrandLogo } from "@/components/common/ui";

import { api, login, useAuth } from "@/api/client";

export default function Login() {

 const nav = useNavigate(); const [resetToken, setResetToken] = useState(() => captureCredential("token"));
 useEffect(() => { clearCredential("token"); }, []);

 const [identifier, setIdentifier] = useState(""); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [otp, setOtp] = useState(""); const [forgot, setForgot] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [message, setMessage] = useState("");

 const submit = async () => { setBusy(true); setError(""); setMessage(""); try { if (resetToken) { if (password !== confirm) throw new Error("Passwords do not match"); await api.setPassword(resetToken, password); clearCredential("token"); setResetToken(null); setPassword(""); setConfirm(""); setMessage("Password set. You can now sign in after any required staff approval or MFA enrollment."); } else if (forgot) { await api.forgot(identifier); setMessage("If the account is eligible, a reset link will be delivered."); } else { await login(identifier, password, otp || undefined); nav(useAuth.getState().user?.role === "KITCHEN" ? "/kitchen/orders" : useAuth.getState().user?.role === "WAITER" ? "/waiter/home" : useAuth.getState().user?.role === "CASHIER" ? "/cashier" : "/owner/dashboard"); } } catch (e) { setError(e instanceof Error ? e.message : "Sign in failed"); } finally { setBusy(false); } };

 return <div className="flex min-h-screen items-center justify-center bg-surface p-5"><div className="w-full max-w-md"><div className="mb-5 flex justify-center"><BrandLogo /></div><form className="card p-7" onSubmit={e => { e.preventDefault(); void submit(); }}><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700"><ShieldCheck /></div><h1 className="mt-4 text-center text-2xl font-extrabold">{resetToken ? "Set your password" : forgot ? "Reset password" : "Sign in"}</h1>{!resetToken && <label className="mt-5 block field-label">Email or phone<input required autoComplete="username" className="input mt-2" value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="Email or +91 phone number" /></label>}{!forgot && <label className="mt-4 block field-label">Password<input required type="password" autoComplete={resetToken ? "new-password" : "current-password"} className="input mt-2" value={password} onChange={e => setPassword(e.target.value)} /></label>}{resetToken ? <label className="mt-4 block field-label">Confirm password<input required type="password" autoComplete="new-password" className="input mt-2" value={confirm} onChange={e => setConfirm(e.target.value)} /></label> : !forgot && <label className="mt-4 block field-label">Authenticator code (if enrolled)<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input mt-2" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))} /></label>}{error && <p className="mt-4 text-sm text-coral-700" role="alert">{error}</p>}{message && <p className="mt-4 text-sm text-mint-700" role="status">{message}</p>}<button disabled={busy} className="btn-primary mt-6 w-full">{busy ? "Please wait…" : resetToken ? "Set password" : forgot ? "Send reset link" : "Sign in"}</button>{!resetToken && <button type="button" className="mt-4 text-sm font-bold text-brand-700" onClick={() => { setForgot(!forgot); setError(""); }}>{forgot ? "Back to sign in" : "Forgot password?"}</button>}{resetToken && <Link className="mt-4 block text-brand-700" to="/login">Go to sign in</Link>}<div className="mt-5 flex justify-between text-sm"><Link to="/waiter/onboarding">Join your restaurant</Link><Link to="/demo">Explore demo</Link></div></form></div></div>;

}

