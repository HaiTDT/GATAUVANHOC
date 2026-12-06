import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        // Core Brand — Warm Editorial Academy
        primary: "#7C4D2B", // Rich literary chestnut walnut (WCAG AA on ivory & white)
        "primary-dark": "#5F391E",
        "primary-light": "#F2E9DC",
        "primary-fixed": "#F5E6D3",
        "on-primary": "#FFFFFF",
        "on-primary-fixed": "#3D2310",

        // Secondary Academic Accent — Scholarly Pine Teal
        secondary: "#2D5F52",
        "secondary-dark": "#21473D",
        "secondary-fixed": "#DCECE7",
        "on-secondary": "#FFFFFF",

        // Warm Gold Ochre Accent
        accent: "#C88A36",
        "accent-soft": "#FBF1DF",

        // Legacy & Semantic Aliases (ensures full visual harmony across every page)
        brand: "#F2E9DC",
        "brand-dark": "#653C1F",
        pearl: "#F2E9DC",
        sage: "#2D5F52",
        rosewood: "#8C323B",

        // Warm Paper Surfaces (Material-3 inspired tokens)
        background: "#FBF8F3",
        surface: "#FBF8F3",
        "surface-container-lowest": "#FFFFFF",
        "surface-container-low": "#F7F2EA",
        "surface-container": "#F2E9DC",
        "surface-container-high": "#EAE0D2",
        "surface-container-highest": "#DFD2C0",
        "surface-variant": "#EFE7DC",

        // Espresso Typography Inks & Borders
        "on-surface": "#261C15",
        "on-surface-variant": "#615246",
        outline: "#9C8D7E",
        "outline-variant": "#E5DACB",

        // Semantic Feedback
        error: "#B83B3B",
        "error-container": "#FDECEC",
      },
      borderRadius: {
        DEFAULT: "0.875rem",
        lg: "1.25rem",
        xl: "1.5rem",
        "2xl": "1.75rem",
        "3xl": "2rem",
        full: "9999px"
      },
      fontFamily: {
        headline: ["var(--font-sans)", "system-ui", "sans-serif"],
        body: ["var(--font-sans)", "system-ui", "sans-serif"],
        label: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "Cambria", "serif"]
      },
      boxShadow: {
        editorial: "0 1px 2px rgba(38, 28, 21, 0.04), 0 12px 32px -12px rgba(124, 77, 43, 0.12)",
        "editorial-hover": "0 4px 10px rgba(38, 28, 21, 0.05), 0 22px 42px -14px rgba(124, 77, 43, 0.18)"
      }
    }
  },
  plugins: []
};

export default config;
