import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const config: Config = {
  content: [
    path.join(projectRoot, "src/pages/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(projectRoot, "src/components/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(projectRoot, "src/app/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(projectRoot, "src/domains/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(projectRoot, "src/shared/**/*.{js,ts,jsx,tsx,mdx}"),
  ],
  safelist: [
    "col-start-1",
    "row-start-1",
    "justify-self-end",
    "self-start",
    "h-[4.75rem]",
    "h-[5.25rem]",
    "h-[7.25rem]",
    "h-[8rem]",
    "h-[9.75rem]",
    "h-[10.75rem]",
    "h-[12.25rem]",
    "h-[13.5rem]",
    "h-[14.75rem]",
    "h-[16.25rem]",
  ],
  theme: {
    extend: {
      screens: {
        /** Home catalog: 2 columns from 421px until catalog-3col. */
        "catalog-2col": "421px",
        /** Home catalog: 3 columns from 648px until catalog-4col. */
        "catalog-3col": "648px",
        /** Home catalog: 4 columns from 880px until catalog-5col (services/products). */
        "catalog-4col": "880px",
        /** Home catalog: 5 columns from 1440px (services/products). */
        "catalog-5col": "1440px",
        /** Home catalog Pages tab: 4 columns from 1440px until catalog-page-5col. */
        "catalog-page-4col": "1440px",
        /** Home catalog Pages tab: 5 columns from 2400px. */
        "catalog-page-5col": "2400px",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        heading: ["var(--font-heading)", "sans-serif"],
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
              "0 0 0 0 hsl(var(--logo-from) / 0.32), 0 0 0 1px hsl(var(--logo-from) / 0.32), 0 2px 8px hsl(var(--logo-to) / 0.24)",
          },
          "50%": {
            boxShadow:
              "0 0 0 10px hsl(var(--logo-to) / 0), 0 0 0 1px hsl(var(--logo-from) / 0.5), 0 8px 22px hsl(var(--logo-to) / 0.32)",
          },
        },
      },
      animation: {
        "edit-pulse": "edit-pulse 2.2s ease-in-out infinite",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
