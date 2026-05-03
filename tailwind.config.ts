import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Semantic tokens (resolve to CSS variables, switch with .dark on <html>)
        canvas: "rgb(var(--bg-canvas) / <alpha-value>)",
        surface: "rgb(var(--bg-surface) / <alpha-value>)",
        elevated: "rgb(var(--bg-elevated) / <alpha-value>)",
        ink: "rgb(var(--fg-primary) / <alpha-value>)",
        muted: "rgb(var(--fg-muted) / <alpha-value>)",
        subtle: "rgb(var(--fg-subtle) / <alpha-value>)",
        line: "rgb(var(--border-subtle) / <alpha-value>)",
        strong: "rgb(var(--border-strong) / <alpha-value>)",
        // Brand expanded — primary orange + 4 accent droplets from logo
        convergeo: {
          orange: "#cd5c34",
          50: "#fdf5f1",
          100: "#fae6dc",
          200: "#f4cab6",
          300: "#eba485",
          400: "#df7d56",
          500: "#cd5c34",
          600: "#b04826",
          700: "#923921",
          800: "#74301f",
          900: "#5e291c",
          // Logo droplet accents
          blue: "#2C5BD0",
          green: "#2C9A4F",
          magenta: "#B73489",
          red: "#B73326",
          ink: "#1a1a1a",
          stone: "#f7f7f6",
          line: "#e7e5e4",
          muted: "#78716c",
        },
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "system-ui", "sans-serif"],
        display: ["ui-serif", "Georgia", "Cambria", "Times New Roman", "serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1rem",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15,15,15,0.04), 0 4px 16px -8px rgba(15,15,15,0.06)",
        elevated: "0 4px 12px -4px rgba(15,15,15,0.10), 0 12px 32px -16px rgba(15,15,15,0.18)",
        ring: "0 0 0 4px rgba(205,92,52,0.18)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in-right": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
      },
      animation: {
        shimmer: "shimmer 1.5s linear infinite",
        "fade-in": "fade-in 0.4s ease-out",
        "slide-in-right": "slide-in-right 0.3s ease-out",
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
      },
      backgroundImage: {
        "hero-light":
          "radial-gradient(circle at 20% 0%, rgba(205,92,52,0.06), transparent 55%), linear-gradient(180deg, #fcfbfa 0%, #f7f7f6 100%)",
        "hero-dark":
          "radial-gradient(circle at 20% 0%, rgba(205,92,52,0.18), transparent 55%), linear-gradient(180deg, #131313 0%, #0d0d0d 100%)",
      },
    },
  },
  plugins: [typography],
};

export default config;
