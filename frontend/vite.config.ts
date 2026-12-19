import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const assets = (env.VITE_ASSET_ORIGINS ?? "").split(",").filter(Boolean).map(raw => {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error("VITE_ASSET_ORIGINS must contain HTTPS origins");
    return url.origin;
  });
  const ws = env.VITE_PUBLIC_WS_ORIGIN ? new URL(env.VITE_PUBLIC_WS_ORIGIN) : null;
  if (ws && (ws.protocol !== "wss:" || ws.pathname !== "/" || ws.search || ws.hash || ws.username)) throw new Error("VITE_PUBLIC_WS_ORIGIN must be an exact WSS origin");
  const backend = env.VITE_API_PROXY_TARGET || "http://127.0.0.1:18080";
  const csp = [
    "default-src 'self'",
    "script-src 'self' https://checkout.razorpay.com https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    `img-src 'self' data: blob: ${assets.join(" ")}`,
    `connect-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://challenges.cloudflare.com ${ws?.origin ?? ""}`,
    "frame-src https://api.razorpay.com https://checkout.razorpay.com https://challenges.cloudflare.com",
    "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
  ].join("; ");
  return {
    server: { proxy: { "/api": backend, "/ws": { target: backend.replace(/^http/, "ws"), ws: true } } },
    preview: { headers: {
      "Content-Security-Policy": csp, "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY", "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(self)",
      "Cache-Control": "no-store",
    } },
    plugins: [react()],
    resolve: { alias: {
      "@/data/seed": path.resolve(__dirname, command === "build" ? "./src/data/production.ts" : "./src/data/seed.ts"),
      "@": path.resolve(__dirname, "./src"),
    } },
  };
});
