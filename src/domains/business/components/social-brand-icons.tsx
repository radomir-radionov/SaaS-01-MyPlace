import { useId, type SVGProps } from "react";
import { cn } from "@/shared/lib/utils";

type IconProps = SVGProps<SVGSVGElement>;

const brandIconClass = "size-4 shrink-0";

/** Official-style brand marks — fixed colors, consistent 16px footprint. */
export function InstagramBrandIcon({ className, ...props }: IconProps) {
  // Sanitize useId() — colons break url(#…) references; keep IDs unique across
  // duplicate mounts (hidden SSR/mobile copies) so gradients don't resolve to a 0×0 SVG.
  const gradientId = `mp-ig-${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-hidden
      className={cn(brandIconClass, className)}
      {...props}
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FD5949" />
          <stop offset="50%" stopColor="#D6249F" />
          <stop offset="100%" stopColor="#285AEB" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${gradientId})`}
        d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a3.999 3.999 0 1 1 0-7.998 3.999 3.999 0 0 1 0 7.998zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"
      />
    </svg>
  );
}

export function TelegramBrandIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-hidden
      className={cn(brandIconClass, className)}
      {...props}
    >
      <path
        fill="#26A5E4"
        d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.359 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
      />
    </svg>
  );
}

export function GoogleBrandIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-hidden
      className={cn(brandIconClass, className)}
      {...props}
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export type SocialBrand = "instagram" | "telegram" | "google";

export function detectSocialBrand(href: string, name?: string): SocialBrand | null {
  const value = `${href} ${name ?? ""}`.toLowerCase();
  if (
    value.includes("instagram.com") ||
    value.includes("instagr.am") ||
    /\binstagram\b/.test(value)
  ) {
    return "instagram";
  }
  if (
    value.includes("t.me") ||
    value.includes("telegram.me") ||
    value.includes("telegram.org") ||
    /\btelegram\b/.test(value)
  ) {
    return "telegram";
  }
  if (
    value.includes("google.com") ||
    value.includes("g.page") ||
    value.includes("goo.gl/maps") ||
    value.includes("maps.app.goo.gl") ||
    /\bgoogle\b/.test(value)
  ) {
    return "google";
  }
  return null;
}

const brandPillHoverClass: Record<SocialBrand, string> = {
  instagram: "hover:border-[#E4405F]/35",
  telegram: "hover:border-[#26A5E4]/35",
  google: "hover:border-brand-accent/35",
};

export function socialBrandHoverClass(brand: SocialBrand | null): string {
  if (!brand) return "hover:border-brand-accent/35";
  return brandPillHoverClass[brand];
}

export function SocialBrandIcon({
  brand,
  className,
}: {
  brand: SocialBrand;
  className?: string;
}) {
  switch (brand) {
    case "instagram":
      return <InstagramBrandIcon className={className} />;
    case "telegram":
      return <TelegramBrandIcon className={className} />;
    case "google":
      return <GoogleBrandIcon className={className} />;
  }
}

/** Compact profile / connect row — borderless brands sit in the same 40px tap target as phone/email tiles. */
export function connectLinkBrandIconClass(brand: SocialBrand): string {
  switch (brand) {
    case "telegram":
      return "size-[1.875rem] shrink-0";
    case "instagram":
      return "size-8 shrink-0";
    case "google":
      return "size-7 shrink-0";
  }
}

/** Contact options dialog icon tile. */
export function contactDialogBrandIconClass(brand: SocialBrand): string {
  switch (brand) {
    case "telegram":
      return "size-5 shrink-0";
    case "instagram":
      return "size-[1.35rem] shrink-0";
    case "google":
      return "size-5 shrink-0";
  }
}

