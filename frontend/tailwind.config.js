/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Warm neutral canvas
        cream: {
          50: "#FFFCF9",
          100: "#FAF5EF",
          200: "#F4EBE1",
          300: "#EDDFD2",
        },
        // Text / dark surfaces
        ink: {
          950: "#171210",
          900: "#241C17",
          800: "#3B312A",
          700: "#554A42",
          600: "#6B5F57",
          500: "#857971",
          400: "#A79C94",
          300: "#CBC2BA",
        },
        // Existing brand accent, retuned to a warm orange
        brand: {
          50: "#FFF5EE",
          100: "#FFE8D9",
          200: "#FFD2B5",
          300: "#FFB58C",
          400: "#FF9463",
          500: "#F97316",
          600: "#E85D04",
          700: "#C2410C",
          800: "#9A3412",
          900: "#7C2D12",
          hero: "#241C17",
        },
        coral: {
          50: "#FFF1F2",
          100: "#FFE1E5",
          200: "#FFC7D0",
          400: "#FB7185",
          500: "#F4657A",
          600: "#E4485F",
        },
        mint: {
          50: "#EFFAF3",
          100: "#DCF3E4",
          500: "#2F9E6E",
          700: "#14724D",
        },
        line: "#EFE6DC",
        surface: "#FAF5EF",
        // QR ordering app — driven by scoped CSS variables (light + dark)
        qt: {
          bg: "rgb(var(--qt-bg) / <alpha-value>)",
          surface: "rgb(var(--qt-surface) / <alpha-value>)",
          surface2: "rgb(var(--qt-surface-2) / <alpha-value>)",
          primary: "rgb(var(--qt-primary) / <alpha-value>)",
          "primary-fg": "rgb(var(--qt-primary-fg) / <alpha-value>)",
          accent: "rgb(var(--qt-accent) / <alpha-value>)",
          ink: "rgb(var(--qt-ink) / <alpha-value>)",
          muted: "rgb(var(--qt-muted) / <alpha-value>)",
          line: "rgb(var(--qt-line) / <alpha-value>)",
          soft: "rgb(var(--qt-soft) / <alpha-value>)",
          success: "rgb(var(--qt-success) / <alpha-value>)",
          danger: "rgb(var(--qt-danger) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["Manrope", "Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
        editorial: ["Cormorant Garamond", "Georgia", "serif"],
        ui: ["Manrope", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(36,28,23,0.04), 0 10px 30px -22px rgba(36,28,23,0.25)",
        pop: "0 24px 60px -24px rgba(36,28,23,0.35)",
        "qt-soft": "0 1px 1px rgba(43,23,31,0.03), 0 18px 40px -32px rgba(43,23,31,0.35)",
        "qt-lift": "0 24px 60px -28px rgba(43,23,31,0.45)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};
