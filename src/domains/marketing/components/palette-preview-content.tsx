"use client";

import type { ReactNode } from "react";
import { MessageCircle, Search, Star } from "lucide-react";
import { CatalogHeroGnawEdges } from "@/domains/marketing/components/catalog-hero-gnaw-edges";
import {
  currentPalette,
  hslToHex,
  paletteToCssVars,
  type PaletteDefinition,
} from "@/domains/marketing/palette/palette-tokens";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

function Swatch({
  label,
  hex,
  hsl,
}: Readonly<{ label: string; hex: string; hsl?: string }>) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="size-9 shrink-0 rounded-lg border border-black/10 shadow-sm"
        style={{ backgroundColor: hsl ? `hsl(${hsl})` : hex }}
        aria-hidden
      />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-foreground">{label}</p>
        <p className="font-mono text-[10px] text-muted-foreground">{hex}</p>
      </div>
    </div>
  );
}

function PaletteSwatches({ palette }: Readonly<{ palette: PaletteDefinition }>) {
  const rows = [
    { label: "Primary (CTA)", hsl: palette.hsl.primary },
    { label: "Accent (links)", hsl: palette.hsl.accent },
    { label: "Price", hsl: palette.hsl.price },
    { label: "Background", hsl: palette.hsl.background },
    { label: "Foreground", hsl: palette.hsl.foreground },
    { label: "Muted text", hsl: palette.hsl.mutedForeground },
    { label: "Brand text", hex: palette.brand.text },
    { label: "Brand muted", hex: palette.brand.muted },
  ] as const;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {rows.map((row) =>
        "hsl" in row ? (
          <Swatch key={row.label} label={row.label} hsl={row.hsl} hex={hslToHex(row.hsl)} />
        ) : (
          <Swatch key={row.label} label={row.label} hex={row.hex} />
        ),
      )}
    </div>
  );
}

function MiniHomeMock({ palette }: Readonly<{ palette: PaletteDefinition }>) {
  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl text-center">
        <CatalogHeroGnawEdges />
        <div className="relative z-[2] px-10 py-8 sm:px-14">
          <h3 className="font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Search sellers, services, and products
          </h3>
          <p className="mt-3 text-lg text-white/80">
            Browse public MyPlace pages. Open any result to see the full seller profile.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-background px-4 py-6 text-center">
        <h3 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Find local{" "}
          <span
            className={cn(
              palette.heroGradient
                ? "bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent"
                : "marketing-hero-highlight",
            )}
          >
            services
          </span>{" "}
          near you
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Shell tokens on white — <code className="font-mono text-xs">text-foreground</code> /{" "}
          <code className="font-mono text-xs">text-muted-foreground</code>.
        </p>
      </div>

      <div className="flex gap-2 rounded-xl border border-border bg-card p-2 shadow-sm">
        <div className="flex flex-1 items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
          <Search className="size-4 shrink-0 text-accent" aria-hidden />
          <span>Massage, nails, coffee…</span>
        </div>
        <Button size="sm" className="shrink-0 px-4">
          Search
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <CatalogCardMock />
        <BusinessCtaMock />
      </div>
    </div>
  );
}

function CatalogCardMock() {
  return (
    <article className="business-card overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
      <div className="relative h-24 bg-gradient-to-br from-brand-accent/25 via-muted to-muted" />
      <div className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <h4 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
            Deep tissue massage — 60 min
          </h4>
          <span className="shrink-0 text-lg font-extrabold tabular-nums text-price">$65</span>
        </div>
        <p className="text-xs text-muted-foreground">Zen Studio Spa</p>
        <Badge variant="secondary" className="text-[10px] font-medium normal-case">
          Wellness
        </Badge>
      </div>
    </article>
  );
}

function BusinessCtaMock() {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-brand-border bg-brand-bg p-4">
      <div>
        <p className="business-section-label">Public business page</p>
        <h4 className="mt-2 text-base font-bold text-brand-text">Book now — same day slots</h4>
        <p className="mt-1 text-xs text-brand-muted">
          Surfaces stay quiet so the offer and CTA stay loud.
        </p>
        <div className="mt-2 flex items-center gap-1 text-amber-500">
          {Array.from({ length: 5 }).map((_, index) => (
            <Star key={index} className="size-3.5 fill-current" aria-hidden />
          ))}
          <span className="ml-1 text-xs text-brand-muted">4.9 (128)</span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="business-btn-primary inline-flex items-center gap-1.5">
          Message
          <MessageCircle className="size-3.5" aria-hidden />
        </button>
        <button type="button" className="business-btn-secondary">
          View menu
        </button>
      </div>
    </div>
  );
}

type TypographyStyleExample = Readonly<{
  id: string;
  name: string;
  description: string;
  usage: string;
  sourceLabel: string;
  classSnippet: string;
  preview: ReactNode;
}>;

const typographyExamples: TypographyStyleExample[] = [
  {
    id: "home-catalog-hero",
    name: "Home catalog hero",
    description:
      "Public home hero — logo gradient with smooth scalloped edges on all four sides (clip-path) and white copy.",
    usage: "home-catalog-search-content.tsx hero block",
    sourceLabel: "home-catalog-search-content.tsx",
    classSnippet: `.brand-logo-gradient /* logo mark gradient */

<h1 className="font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
  {t("title")}
</h1>
<p className="mt-3 pb-7 text-lg text-white/80">{t("subtitle")}</p>`,
    preview: (
      <div className="relative overflow-hidden rounded-xl text-center">
        <CatalogHeroGnawEdges />
        <div className="relative z-[2] px-10 py-8 sm:px-14">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Search sellers, services, and products
          </h1>
          <p className="mt-3 pb-7 text-lg text-white/80">
            Browse public MyPlace pages. Open any result to see the full seller profile.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "shell-page-header",
    name: "Shell page header",
    description:
      "Dashboard and settings pages — heading font with default foreground tokens on white background.",
    usage: 'font-heading + text-foreground / text-muted-foreground',
    sourceLabel: "dashboard-*-content.tsx",
    classSnippet: `<h1 className="font-heading text-2xl font-bold tracking-tight">
  {t("title")}
</h1>
<p className="mt-1 text-sm text-muted-foreground">{description}</p>`,
    preview: (
      <div className="rounded-xl border border-border bg-background px-4 py-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Following
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Businesses you follow appear here for quick access.
        </p>
      </div>
    ),
  },
  {
    id: "brand-public-page",
    name: "Brand public page",
    description:
      "Seller-facing business page copy — brand text and muted on white or brand surfaces.",
    usage: "text-brand-text / text-brand-muted",
    sourceLabel: "business-public-page-content.tsx",
    classSnippet: `<h2 className="text-xl font-bold text-brand-text">{title}</h2>
<p className="text-sm text-brand-muted">{description}</p>
<p className="business-section-label">Section label</p>`,
    preview: (
      <div className="rounded-xl border border-brand-border bg-brand-bg px-4 py-6">
        <p className="business-section-label">Public business page</p>
        <h2 className="mt-2 text-xl font-bold text-brand-text">Zen Studio Spa</h2>
        <p className="mt-1 text-sm text-brand-muted">
          Massage, wellness, and same-day booking in downtown.
        </p>
      </div>
    ),
  },
  {
    id: "hero-highlight",
    name: "marketing-hero-highlight",
    description: "Accent word in marketing headlines — solid brand magenta, no gradient clip.",
    usage: 'className="marketing-hero-highlight"',
    sourceLabel: "globals.css",
    classSnippet: `.marketing-hero-highlight {
  color: var(--brand-accent); /* #cb11ab */
}`,
    preview: (
      <div className="rounded-xl border border-border bg-background px-4 py-6 text-center">
        <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Grow your business on{" "}
          <span className="marketing-hero-highlight">MyPlace</span>
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Use for a single emphasized word in shell marketing copy.
        </p>
      </div>
    ),
  },
  {
    id: "token-comparison",
    name: "Token comparison on gradient",
    description:
      "Side-by-side: shell muted tokens vs brand tokens on app-soft-gradient — prefer brand pair for hero copy.",
    usage: "Prefer text-brand-text + text-brand-muted on .app-soft-gradient",
    sourceLabel: "globals.css :root",
    classSnippet: `/* Shell (lower contrast on gradient) */
text-foreground / text-muted-foreground

/* Brand (home hero) */
text-brand-text   → var(--brand-text)   #2d1b33
text-brand-muted  → var(--brand-muted)  #6b5c70`,
    preview: (
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="relative overflow-hidden rounded-xl px-3 py-6 text-center">
          <div className="app-soft-gradient pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-muted-foreground">
              Shell tokens
            </p>
            <p className="text-lg font-bold text-foreground">Find sellers</p>
            <p className="text-sm text-muted-foreground">Search public pages…</p>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-xl px-3 py-6 text-center">
          <div className="app-soft-gradient pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative space-y-2">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-brand-muted">
              Brand tokens
            </p>
            <p className="font-heading text-lg font-bold text-brand-text">Find sellers</p>
            <p className="text-sm text-brand-muted">Search public pages…</p>
          </div>
        </div>
      </div>
    ),
  },
];

function TypographyStyleCard({ example }: Readonly<{ example: TypographyStyleExample }>) {
  return (
    <article className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <header className="mb-3 space-y-1">
        <h3 className="font-mono text-sm font-semibold text-foreground">{example.name}</h3>
        <p className="text-xs leading-relaxed text-muted-foreground">{example.description}</p>
        <p className="text-[10px] text-muted-foreground">
          <span className="font-semibold text-foreground">Use:</span>{" "}
          <code className="font-mono text-foreground">{example.usage}</code>
          {" · "}
          <span className="font-semibold text-foreground">Source:</span>{" "}
          <code className="font-mono text-foreground">{example.sourceLabel}</code>
        </p>
      </header>

      <div
        className="mb-4 overflow-hidden rounded-xl border border-border bg-muted/30 p-4"
        aria-label={`${example.name} typography preview`}
      >
        {example.preview}
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-muted-foreground">
          Classes
        </p>
        <pre className="overflow-x-auto rounded-lg bg-muted/50 p-3 font-mono text-[10px] leading-relaxed text-foreground">
          <code>{example.classSnippet}</code>
        </pre>
      </div>
    </article>
  );
}

function TypographyStylesSection() {
  return (
    <section
      className="mx-auto mt-14 max-w-xl space-y-5 border-t border-border/70 pt-10 pb-8"
      style={paletteToCssVars(currentPalette)}
      aria-label="Typography styles reference"
    >
      <header className="space-y-2 text-center">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-muted-foreground">
          Components
        </p>
        <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Typography & text colors
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Heading copy uses{" "}
          <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-xs text-foreground shadow-sm">
            font-heading
          </code>{" "}
          (Outfit). Home hero uses{" "}
          <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-xs text-foreground shadow-sm">
            text-white
          </code>{" "}
          /{" "}
          <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-xs text-foreground shadow-sm">
            text-white/80
          </code>{" "}
          on{" "}
          <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-xs text-foreground shadow-sm">
            .brand-logo-gradient
          </code>
          .
        </p>
      </header>

      <div className="grid gap-4">
        {typographyExamples.map((example) => (
          <TypographyStyleCard key={example.id} example={example} />
        ))}
      </div>
    </section>
  );
}

type ButtonStyleExample = Readonly<{
  id: string;
  name: string;
  description: string;
  usage: string;
  sourceLabel: string;
  cssSnippet: string;
  preview: ReactNode;
}>;

const shadcnButtonExamples: ButtonStyleExample[] = [
  {
    id: "default",
    name: "default",
    description: "Primary shell CTA — solid magenta with soft glow shadow.",
    usage: 'variant="default" (default)',
    sourceLabel: "button.tsx",
    cssSnippet: `variant: {
  default:
    "bg-primary text-primary-foreground shadow-[var(--shadow-primary)] hover:shadow-[var(--shadow-primary-hover)] ...",
}`,
    preview: <Button size="sm">Search</Button>,
  },
  {
    id: "gradient",
    name: "gradient",
    description: "Magenta → price gradient — pricing cards, Upgrade to Pro.",
    usage: 'variant="gradient"',
    sourceLabel: "button.tsx + globals.css",
    cssSnippet: `.brand-cta-gradient {
  @apply border border-white/20 bg-gradient-to-r from-primary to-price ...;
}`,
    preview: (
      <Button size="sm" variant="gradient">
        Upgrade to Pro
      </Button>
    ),
  },
  {
    id: "secondary",
    name: "secondary",
    description: "Accent lilac fill (52% L) with white label — secondary emphasis in browse shell.",
    usage: 'variant="secondary"',
    sourceLabel: "button.tsx",
    cssSnippet: `secondary:
  "bg-accent text-accent-foreground shadow-[var(--shadow-accent)] hover:shadow-[var(--shadow-accent-hover)] ..."`,
    preview: (
      <Button size="sm" variant="secondary">
        Secondary
      </Button>
    ),
  },
  {
    id: "outline",
    name: "outline",
    description: "Neutral border on white — forms, secondary actions, dialogs.",
    usage: 'variant="outline"',
    sourceLabel: "button.tsx",
    cssSnippet: `outline:
  "border border-border bg-background text-foreground shadow-sm hover:bg-muted/40 ..."`,
    preview: (
      <Button size="sm" variant="outline">
        Cancel
      </Button>
    ),
  },
  {
    id: "ghost",
    name: "ghost",
    description: "No chrome — sidebar icon buttons, compact toolbars.",
    usage: 'variant="ghost"',
    sourceLabel: "button.tsx",
    cssSnippet: `ghost: "text-foreground hover:bg-muted hover:text-foreground"`,
    preview: (
      <Button size="sm" variant="ghost">
        Menu
      </Button>
    ),
  },
  {
    id: "link",
    name: "link",
    description: "Text-only primary color — inline actions, catalogue “see all”.",
    usage: 'variant="link"',
    sourceLabel: "button.tsx",
    cssSnippet: `link: "h-auto min-h-0 p-0 text-primary shadow-none hover:text-primary/90 ..."`,
    preview: (
      <Button size="sm" variant="link">
        See all
      </Button>
    ),
  },
  {
    id: "destructive",
    name: "destructive",
    description: "Errors and irreversible actions — delete account, remove item.",
    usage: 'variant="destructive"',
    sourceLabel: "button.tsx",
    cssSnippet: `destructive:
  "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90"`,
    preview: (
      <Button size="sm" variant="destructive">
        Delete
      </Button>
    ),
  },
];

const businessButtonExamples: ButtonStyleExample[] = [
  {
    id: "business-primary",
    name: "business-btn-primary",
    description: "Public business page main CTA — accent fill, rounded-xl.",
    usage: 'className="business-btn-primary"',
    sourceLabel: "globals.css",
    cssSnippet: `.business-btn-primary {
  @apply rounded-xl bg-accent px-6 py-2.5 text-sm font-medium text-accent-foreground;
  box-shadow: var(--shadow-accent);
  /* hover: var(--shadow-accent-hover) */
}`,
    preview: (
      <button type="button" className="business-btn-primary inline-flex items-center gap-1.5">
        Message
        <MessageCircle className="size-3.5" aria-hidden />
      </button>
    ),
  },
  {
    id: "business-secondary",
    name: "business-btn-secondary",
    description: "Outlined white on brand surface — follow, share, icon chrome.",
    usage: 'className="business-btn-secondary"',
    sourceLabel: "globals.css",
    cssSnippet: `.business-btn-secondary {
  @apply rounded-lg border border-brand-border bg-white px-6 py-2.5
    text-sm font-semibold text-brand-text hover:bg-neutral-50;
}`,
    preview: (
      <button type="button" className="business-btn-secondary">
        View menu
      </button>
    ),
  },
  {
    id: "brand-cta-gradient",
    name: "brand-cta-gradient",
    description: "Gradient utility — also used by Button variant=\"gradient\".",
    usage: 'className="brand-cta-gradient" or variant="gradient"',
    sourceLabel: "globals.css",
    cssSnippet: `.brand-cta-gradient {
  @apply border border-white/20 bg-gradient-to-r from-primary to-price
    text-primary-foreground; box-shadow: var(--shadow-primary); ...;
}`,
    preview: (
      <button type="button" className="brand-cta-gradient inline-flex h-9 items-center rounded-full px-4 text-xs font-medium">
        Get Pro
      </button>
    ),
  },
];

function ButtonStyleCard({ example }: Readonly<{ example: ButtonStyleExample }>) {
  return (
    <article className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <header className="mb-3 space-y-1">
        <h3 className="font-mono text-sm font-semibold text-foreground">{example.name}</h3>
        <p className="text-xs leading-relaxed text-muted-foreground">{example.description}</p>
        <p className="text-[10px] text-muted-foreground">
          <span className="font-semibold text-foreground">Use:</span>{" "}
          <code className="font-mono text-foreground">{example.usage}</code>
          {" · "}
          <span className="font-semibold text-foreground">Source:</span>{" "}
          <code className="font-mono text-foreground">{example.sourceLabel}</code>
        </p>
      </header>

      <div
        className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/30 p-4"
        aria-label={`${example.name} button preview`}
      >
        {example.preview}
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-muted-foreground">
          Classes
        </p>
        <pre className="overflow-x-auto rounded-lg bg-muted/50 p-3 font-mono text-[10px] leading-relaxed text-foreground">
          <code>{example.cssSnippet}</code>
        </pre>
      </div>
    </article>
  );
}

function ButtonSizesRow() {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <header className="mb-3 space-y-1">
        <h3 className="text-sm font-semibold text-foreground">Sizes</h3>
        <p className="text-xs text-muted-foreground">
          <code className="font-mono text-foreground">sm</code>,{" "}
          <code className="font-mono text-foreground">default</code>,{" "}
          <code className="font-mono text-foreground">lg</code>,{" "}
          <code className="font-mono text-foreground">icon</code> — all variants use{" "}
          <code className="font-mono text-foreground">rounded-full</code>.
        </p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm">Small</Button>
        <Button>Default</Button>
        <Button size="lg">Large</Button>
        <Button size="icon" variant="outline" aria-label="Icon button example">
          <Search className="size-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}

function ButtonStylesSection() {
  return (
    <section
      className="mx-auto mt-10 max-w-xl space-y-5"
      style={paletteToCssVars(currentPalette)}
      aria-label="Button styles reference"
    >
      <header className="space-y-2 text-center">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-muted-foreground">
          Components
        </p>
        <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Button styles
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Shell uses{" "}
          <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-xs text-foreground shadow-sm">
            &lt;Button /&gt;
          </code>{" "}
          from{" "}
          <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-xs text-foreground shadow-sm">
            button.tsx
          </code>
          . Public business pages use{" "}
          <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-xs text-foreground shadow-sm">
            .business-btn-*
          </code>{" "}
          in{" "}
          <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-xs text-foreground shadow-sm">
            globals.css
          </code>
          .
        </p>
      </header>

      <ButtonSizesRow />

      <div className="space-y-3">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">
          &lt;Button /&gt; variants
        </p>
        <div className="grid gap-4">
          {shadcnButtonExamples.map((example) => (
            <ButtonStyleCard key={example.id} example={example} />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">
          Business page (globals.css)
        </p>
        <div className="grid gap-4">
          {businessButtonExamples.map((example) => (
            <ButtonStyleCard key={example.id} example={example} />
          ))}
        </div>
      </div>
    </section>
  );
}

function PalettePanel({ palette }: Readonly<{ palette: PaletteDefinition }>) {
  return (
    <section
      className="mx-auto flex max-w-xl min-w-0 flex-col rounded-3xl border border-border bg-background p-5 shadow-sm sm:p-6"
      style={paletteToCssVars(palette)}
      aria-label={`${palette.name} palette preview`}
    >
      <header className="mb-5 space-y-2 border-b border-border pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
            {palette.name}
          </h2>
          <Badge variant="secondary">Current</Badge>
        </div>
        <p className="text-sm font-medium text-accent">{palette.tagline}</p>
        <p className="text-xs text-muted-foreground">{palette.mood}</p>
        <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1.5">
          <span className="text-[10px] font-black uppercase tracking-[0.16em] text-muted-foreground">
            Best for action
          </span>
          <span className="text-xs font-semibold text-foreground">{palette.bestForAction}</span>
        </div>
      </header>

      <div className="mb-5 space-y-3">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">
          Tokens
        </p>
        <PaletteSwatches palette={palette} />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Button size="sm">Primary action</Button>
        <Button size="sm" variant="outline">
          Secondary
        </Button>
        <Button size="sm" variant="link">
          Link accent
        </Button>
      </div>

      <div className="mb-5 rounded-2xl border border-border bg-muted/30 p-4">
        <p className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">
          In context
        </p>
        <MiniHomeMock palette={palette} />
      </div>

      <div className="rounded-xl bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
        <strong className="text-foreground">Notes:</strong> {palette.rationale}
      </div>
    </section>
  );
}

export function PalettePreviewContent() {
  return (
    <div className="app-soft-gradient min-h-screen text-foreground">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <header className="mx-auto mb-8 max-w-xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-muted-foreground">
            Design reference
          </p>
          <h1 className="mt-3 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Current palette
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Live tokens from{" "}
            <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-foreground shadow-sm">
              globals.css
            </code>
            . Edit there to change the product theme.
          </p>
        </header>

        <PalettePanel palette={currentPalette} />
        <ButtonStylesSection />
        <TypographyStylesSection />
      </div>
    </div>
  );
}
