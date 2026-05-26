import type { CSSProperties } from "react";

/** HSL components without the hsl() wrapper — matches globals.css token format. */
export type PaletteHslTokens = Readonly<{
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  primary: string;
  primaryForeground: string;
  price: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  border: string;
  ring: string;
}>;

/** Box-shadow tokens — keep in sync with :root in globals.css */
export type PaletteShadowTokens = Readonly<{
  primary: string;
  primaryHover: string;
  accent: string;
  accentHover: string;
  gradientRing: string;
}>;

export type PaletteBrandTokens = Readonly<{
  bg: string;
  primary: string;
  accent: string;
  accentRgb: string;
  iconHighlight: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
}>;

export type PaletteDefinition = Readonly<{
  id: string;
  name: string;
  tagline: string;
  mood: string;
  bestForAction: string;
  rationale: string;
  heroGradient?: boolean;
  hsl: PaletteHslTokens;
  shadows: PaletteShadowTokens;
  brand: PaletteBrandTokens;
}>;

/** Live palette — keep in sync with :root in globals.css */
export const currentPalette: PaletteDefinition = {
  id: "current",
  name: "Wildberries",
  tagline: "Marketplace magenta, shop-now energy",
  mood: "Bold · retail · familiar WB feel",
  bestForAction: "Browse → add to cart → checkout",
  heroGradient: true,
  rationale:
    "Signature magenta CTAs drive shopping reflex. Deep violet anchors links and nav; fuchsia prices feel promotional without screaming sale.",
  hsl: {
    background: "0 0% 100%",
    foreground: "285 25% 12%",
    card: "0 0% 100%",
    cardForeground: "285 25% 12%",
    primary: "310 85% 43%",
    primaryForeground: "0 0% 100%",
    price: "328 84% 53%",
    secondary: "300 15% 97%",
    secondaryForeground: "310 48% 52%",
    muted: "300 12% 96%",
    mutedForeground: "285 10% 42%",
    accent: "310 48% 52%",
    accentForeground: "0 0% 100%",
    border: "300 10% 92%",
    ring: "310 85% 43%",
  },
  shadows: {
    primary: "0 2px 8px hsl(310 85% 43% / 0.28)",
    primaryHover: "0 3px 12px hsl(310 85% 43% / 0.34)",
    accent: "0 2px 8px hsl(310 48% 52% / 0.22)",
    accentHover: "0 3px 12px hsl(310 48% 52% / 0.26)",
    gradientRing: "0 4px 20px hsl(310 85% 43% / 0.18)",
  },
  brand: {
    bg: "#ffffff",
    primary: "#470a68",
    accent: "#cb11ab",
    accentRgb: "203 17 171",
    iconHighlight: "#f5b8e4",
    surface: "#ffffff",
    border: "#efe5ef",
    text: "#2d1b33",
    muted: "#6b5c70",
  },
};

export const paletteOptions = [currentPalette] as const;

/** Scoped wrapper for /about (and other marketing landings) — keeps WB colors off the shell. */
export const MARKETING_PAGE_CLASS = "marketing-page";

export function paletteToCssVars(palette: PaletteDefinition): CSSProperties {
  const { hsl, shadows, brand } = palette;

  return {
    "--background": hsl.background,
    "--foreground": hsl.foreground,
    "--card": hsl.card,
    "--card-foreground": hsl.cardForeground,
    "--primary": hsl.primary,
    "--primary-foreground": hsl.primaryForeground,
    "--price": hsl.price,
    "--secondary": hsl.secondary,
    "--secondary-foreground": hsl.secondaryForeground,
    "--muted": hsl.muted,
    "--muted-foreground": hsl.mutedForeground,
    "--accent": hsl.accent,
    "--accent-foreground": hsl.accentForeground,
    "--border": hsl.border,
    "--ring": hsl.ring,
    "--shadow-primary": shadows.primary,
    "--shadow-primary-hover": shadows.primaryHover,
    "--shadow-accent": shadows.accent,
    "--shadow-accent-hover": shadows.accentHover,
    "--shadow-gradient-ring": shadows.gradientRing,
    "--brand-bg": brand.bg,
    "--brand-primary": brand.primary,
    "--brand-accent": brand.accent,
    "--brand-accent-rgb": brand.accentRgb,
    "--brand-icon-highlight": brand.iconHighlight,
    "--brand-surface": brand.surface,
    "--brand-border": brand.border,
    "--brand-text": brand.text,
    "--brand-muted": brand.muted,
    "--logo-from": hsl.primary,
    "--logo-to": hsl.price,
  } as CSSProperties;
}

export function hslToHex(hsl: string): string {
  const parts = hsl.trim().split(/\s+/);
  if (parts.length < 3) return hsl;

  const h = Number.parseFloat(parts[0] ?? "0");
  const s = Number.parseFloat((parts[1] ?? "0").replace("%", "")) / 100;
  const l = Number.parseFloat((parts[2] ?? "0").replace("%", "")) / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h >= 0 && h < 60) {
    r = c;
    g = x;
  } else if (h >= 60 && h < 120) {
    r = x;
    g = c;
  } else if (h >= 120 && h < 180) {
    g = c;
    b = x;
  } else if (h >= 180 && h < 240) {
    g = x;
    b = c;
  } else if (h >= 240 && h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (value: number) =>
    Math.round((value + m) * 255)
      .toString(16)
      .padStart(2, "0");

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}
