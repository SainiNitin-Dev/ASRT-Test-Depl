import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        asrt: {
          bg: "var(--asrt-bg)",
          surface: "var(--asrt-surface)",
          elevated: "var(--asrt-surface-elevated)",
          gold: "var(--asrt-gold)",
          goldLight: "var(--asrt-gold-light)",
          goldDim: "var(--asrt-gold-dim)",
          accent: "var(--asrt-accent)",
          accentHover: "var(--asrt-accent-hover)",
          text: "var(--asrt-text)",
          muted: "var(--asrt-text-muted)",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        sans: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      backgroundImage: {
        "telemetry-grid":
          "linear-gradient(to right, rgba(255,255,255,0.028) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.028) 1px, transparent 1px)",
        "crimson-radial":
          "radial-gradient(ellipse 60% 45% at 50% 0%, rgba(225, 6, 0, 0.12), transparent 70%)",
        "gold-radial":
          "radial-gradient(ellipse 55% 42% at 50% 0%, rgba(201, 164, 92, 0.11), transparent 72%)",
      },
      backgroundSize: {
        "telemetry-grid": "56px 56px",
      },
    },
  },
  plugins: [],
};

export default config;
