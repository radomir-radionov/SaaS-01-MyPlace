import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/domains/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/shared/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      screens: {
        /** Home catalog: 2 columns from 421px until catalog-3col. */
        "catalog-2col": "421px",
        /** Home catalog: 3 columns from 648px until catalog-4col. */
        "catalog-3col": "648px",
        /** Home catalog: 4 columns from 880px until catalog-5col. */
        "catalog-4col": "880px",
        /** Home catalog: 5 columns from 1440px. */
        "catalog-5col": "1440px",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        heading: ["var(--font-outfit)", "sans-serif"],
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        price: "hsl(var(--price))",
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        brand: {
          bg: "var(--brand-bg)",
          primary: "var(--brand-primary)",
          accent: "rgb(var(--brand-accent-rgb) / <alpha-value>)",
          "icon-highlight": "var(--brand-icon-highlight)",
          surface: "var(--brand-surface)",
          border: "var(--brand-border)",
          text: "var(--brand-text)",
          muted: "var(--brand-muted)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      maxWidth: {
        app: "var(--app-max-width)",
      },
      keyframes: {
        "edit-pulse": {
          "0%, 100%": {
            boxShadow:
              "0 0 0 0 rgba(23, 23, 23, 0.2), 0 0 0 1px rgba(23, 23, 23, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06)",
          },
          "50%": {
            boxShadow:
              "0 0 0 8px rgba(23, 23, 23, 0), 0 0 0 1px rgba(23, 23, 23, 0.2), 0 4px 14px rgba(0, 0, 0, 0.08)",
          },
        },
      },
      animation: {
        "edit-pulse": "edit-pulse 2.2s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
