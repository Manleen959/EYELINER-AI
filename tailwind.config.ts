import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#FFFFFF",
        pearl: {
          50: "#FFFDFE",
          100: "#FFF7FA",
          200: "#FEEFF4",
          300: "#FCE0EC",
          400: "#F9C7DD",
        },
        charcoal: {
          DEFAULT: "#2B2B33",
          50: "#F3F3F5",
          100: "#E5E5E8",
          200: "#CBCBD2",
          400: "#7F7F8C",
          600: "#4B4B58",
          800: "#2B2B33",
          900: "#1A1A20",
        },
        metallic: {
          100: "#F4D2E1",
          200: "#F7C6D9",
          300: "#E8A1BF",
          400: "#D4789F",
          500: "#BA5580",
          600: "#9C3C65",
        },
      },
      backgroundImage: {
        "metallic-pink": "linear-gradient(135deg, #F7C6D9 0%, #E8A1BF 35%, #D4789F 70%, #F4D2E1 100%)",
        "metallic-pink-subtle": "linear-gradient(135deg, rgba(247,198,217,0.2) 0%, rgba(232,161,191,0.15) 35%, rgba(212,120,159,0.1) 70%, rgba(244,210,225,0.2) 100%)",
        "metallic-pink-border": "linear-gradient(135deg, #F7C6D9, #E8A1BF, #D4789F, #F4D2E1)",
        "pearl-gradient": "linear-gradient(180deg, #FFFFFF 0%, #FFF7FA 100%)",
        "radial-pearl": "radial-gradient(circle at 50% 0%, rgba(247, 198, 217, 0.15) 0%, rgba(255, 247, 250, 0.6) 40%, rgba(255, 255, 255, 1) 100%)",
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Playfair Display", "Georgia", "serif"],
        sans: ["var(--font-inter)", "Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
      boxShadow: {
        pearl: "0 10px 30px -10px rgba(212, 120, 159, 0.15), 0 4px 6px -4px rgba(43, 43, 51, 0.05)",
        "pearl-lg": "0 20px 40px -15px rgba(212, 120, 159, 0.22), 0 8px 16px -6px rgba(43, 43, 51, 0.06)",
        glow: "0 0 25px rgba(232, 161, 191, 0.45)",
      },
      keyframes: {
        sheen: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(200%)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.6", transform: "scale(1)" },
          "50%": { opacity: "0.9", transform: "scale(1.03)" },
        },
      },
      animation: {
        sheen: "sheen 2.5s infinite",
        "pulse-glow": "pulseGlow 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
