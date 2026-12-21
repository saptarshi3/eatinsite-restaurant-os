import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const backend = env.VITE_API_PROXY_TARGET || "http://127.0.0.1:18080";
  return ({
  define: {
    global: "globalThis",
  },
  server: {
    proxy: {
      "/api": backend,
      "/ws": { target: backend.replace(/^http/, "ws"), ws: true },
    },
  },
  plugins: [react()],
  resolve: {
    alias: { "@/data/seed": path.resolve(__dirname, command === "build" ? "./src/data/production.ts" : "./src/data/seed.ts"), "@": path.resolve(__dirname, "./src") },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          charts: ["recharts"],
          table: ["@tanstack/react-table"],
          motion: ["framer-motion"],
          realtime: ["@stomp/stompjs", "sockjs-client"],
          query: ["@tanstack/react-query", "zustand"],
        },
      },
    },
  },
});
});
