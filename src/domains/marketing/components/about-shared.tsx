"use client";

import type {ReactNode} from "react";
import {ArrowRight, Sparkles} from "lucide-react";

import {Button} from "@/shared/components/ui/button";
import {Link} from "@/shared/i18n/navigation";
import {
  aboutCtaButtonClass,
  aboutCtaIconClass,
} from "@/domains/marketing/components/about-layout";
import {cn} from "@/shared/lib/utils";

/** Solid brand accent for hero emphasis — color comes from scoped marketing tokens. */
export function MarketingHeroHighlight({
  children,
}: Readonly<{children: ReactNode}>) {
  return <span className="marketing-hero-highlight">{children}</span>;
}

export function AboutFeatureCard({
  icon,
  title,
  description,
}: Readonly<{
  icon: ReactNode;
  title: string;
  description: string;
}>) {
  return (
    <div className="group rounded-xl border border-slate-200/80 bg-white p-4 text-center ring-offset-2 transition-[border-color,box-shadow,transform,ring] duration-300 hover:-translate-y-0.5 hover:border-[hsl(var(--logo-from))] hover:shadow-[var(--shadow-logo-hover)] hover:ring-2 hover:ring-[hsl(var(--logo-from)/0.4)] sm:rounded-2xl sm:p-5 md:p-6">
      <div className="brand-logo-gradient relative mx-auto mb-4 flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl text-white shadow-[var(--shadow-logo)] sm:mb-5 sm:h-11 sm:w-11 sm:rounded-2xl">
        <span className="relative z-10 text-white [&_svg]:text-white">{icon}</span>
      </div>
      <h3 className="mb-2 text-base font-bold text-slate-900 sm:mb-2.5 sm:text-lg">
        {title}
      </h3>
      <p className="text-sm leading-relaxed text-slate-500 sm:text-base">{description}</p>
    </div>
  );
}

export function AboutCustomPromo({
  title,
  subtitle,
  ctaLabel,
  ctaHref,
}: Readonly<{
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
}>) {
  return (
    <div
      className={cn(
        "group relative mt-8 overflow-hidden rounded-2xl border border-slate-200/80",
        "bg-[radial-gradient(ellipse_70%_80%_at_0%_0%,hsl(var(--logo-from)/0.12),transparent_50%)]",
        "bg-gradient-to-br from-slate-50/90 via-white to-white p-5 ring-offset-2",
        "transition-[border-color,box-shadow,ring] duration-300",
        "hover:border-[hsl(var(--logo-from))] hover:shadow-[var(--shadow-logo-hover)] hover:ring-2 hover:ring-[hsl(var(--logo-from)/0.35)]",
        "sm:mt-10 sm:p-6 md:p-8",
      )}
    >
      <div className="flex flex-col gap-4 text-left md:flex-row md:items-center md:gap-6 lg:gap-8">
        <div
          className="brand-logo-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-[var(--shadow-logo)] sm:h-12 sm:w-12"
        >
          <Sparkles className="size-6 sm:size-7" aria-hidden />
        </div>
        <div className="min-w-0 flex-1 text-left">
          <h3 className="mb-1.5 text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            {title}
          </h3>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">{subtitle}</p>
        </div>
        <Button
          size="lg"
          variant="gradient"
          className={cn(
            aboutCtaButtonClass,
            "h-9 w-full shrink-0 text-sm sm:h-10 sm:w-auto sm:text-base",
          )}
          asChild
        >
          <Link href={ctaHref}>
            {ctaLabel}
            <ArrowRight className={aboutCtaIconClass} aria-hidden />
          </Link>
        </Button>
      </div>
    </div>
  );
}

export type AboutCtaBandItem = Readonly<{
  title: string;
  subtitle: string;
  buttonLabel: string;
  buttonHref: string;
  variant?: "primary" | "outline";
}>;

function AboutCtaBandCard({
  title,
  subtitle,
  buttonLabel,
  buttonHref,
  variant = "primary",
}: AboutCtaBandItem) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200/90 bg-white p-4 text-center shadow-sm sm:rounded-2xl sm:p-5 md:p-6">
      <h3 className="mb-1.5 text-base font-bold tracking-tight text-slate-900 sm:mb-2 sm:text-lg md:text-xl">
        {title}
      </h3>
      <p className="mb-4 flex-1 text-sm leading-relaxed text-slate-600 sm:mb-5 sm:text-base">
        {subtitle}
      </p>
      <Button
        size="lg"
        variant={variant === "outline" ? "outline" : "gradient"}
        className={cn(aboutCtaButtonClass, "h-9 w-full text-sm sm:h-10 sm:text-base")}
        asChild
      >
        <Link href={buttonHref}>{buttonLabel}</Link>
      </Button>
    </div>
  );
}

export function AboutCtaBand({
  compact = false,
  title,
  subtitle,
  buttonLabel,
  buttonHref,
}: AboutCtaBandItem & Readonly<{compact?: boolean}>) {
  return (
    <section
      className={cn(
        "border-t border-slate-200/80 bg-slate-50/80",
        compact ? "py-6 sm:py-8" : "py-10 md:py-12",
      )}
    >
      <div
        className={cn(
          "mx-auto max-w-2xl text-center",
          compact ? "px-4 sm:px-0" : "container px-4",
        )}
      >
        <h2 className="mb-2 text-lg font-bold tracking-tight text-slate-900 sm:mb-3 sm:text-xl md:text-2xl">
          {title}
        </h2>
        <p className="mx-auto mb-5 max-w-xl text-sm leading-relaxed text-slate-600 sm:mb-6 sm:text-base">
          {subtitle}
        </p>
        <Button
          size="lg"
          variant="gradient"
          className={cn(aboutCtaButtonClass, "h-9 w-full text-sm sm:h-10 sm:w-auto sm:text-base")}
          asChild
        >
          <Link href={buttonHref}>{buttonLabel}</Link>
        </Button>
      </div>
    </section>
  );
}

export function AboutCtaBandGroup({
  compact = false,
  items,
}: Readonly<{
  compact?: boolean;
  items: readonly AboutCtaBandItem[];
}>) {
  return (
    <section
      className={cn(
        "border-t border-slate-200/80 bg-slate-50/80",
        compact ? "py-6 sm:py-8" : "py-10 md:py-12",
      )}
    >
      <div className={cn("mx-auto", compact ? "px-4 sm:px-0" : "container px-4")}>
        <div
          className={cn(
            "grid gap-4 sm:gap-5",
            items.length > 1 ? "md:grid-cols-2 md:gap-5" : "max-w-2xl mx-auto",
          )}
        >
          {items.map((item) => (
            <AboutCtaBandCard
              key={`${item.title}-${item.buttonHref}-${item.variant ?? "primary"}`}
              {...item}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutPreviewMockup({
  caption,
  primaryLine,
  secondaryLine,
}: Readonly<{
  caption: string;
  primaryLine: string;
  secondaryLine: string;
}>) {
  return (
    <div className="relative z-10 w-full rounded-2xl border border-slate-200/80 bg-white/70 p-2 shadow-xl shadow-price/15 backdrop-blur-md sm:rounded-[24px] sm:p-3 md:p-4">
      <div className="relative flex min-h-[180px] w-full flex-col overflow-hidden rounded-xl bg-white ring-1 ring-inset ring-slate-900/[0.06] sm:min-h-[220px] sm:rounded-[18px] md:min-h-[240px] lg:min-h-[260px]">
        <div className="flex items-center gap-1.5 border-b border-slate-200/80 bg-slate-50/90 px-3 py-2 sm:gap-2 sm:px-4 sm:py-2.5">
          <span className="size-2 rounded-full bg-red-400/90 sm:size-2.5" aria-hidden />
          <span className="size-2 rounded-full bg-amber-400/90 sm:size-2.5" aria-hidden />
          <span className="size-2 rounded-full bg-emerald-400/90 sm:size-2.5" aria-hidden />
          <span className="ml-1.5 truncate text-[10px] font-medium text-slate-400 sm:ml-2 sm:text-xs">
            {caption}
          </span>
        </div>

        <div className="brand-logo-gradient h-10 w-full opacity-90 sm:h-12 md:h-14" aria-hidden />

        <div className="relative flex flex-1 flex-col gap-3 px-3 pb-3 pt-0 sm:gap-3.5 sm:px-4 sm:pb-4">
          <div className="-mt-4 flex items-end gap-2.5 sm:-mt-5 sm:gap-3">
            <div
              className="size-9 shrink-0 rounded-xl border-2 border-white bg-slate-100 shadow-sm sm:size-11 sm:rounded-2xl"
              aria-hidden
            />
            <div className="mb-0.5 min-w-0 flex-1 space-y-1.5 pb-0.5" aria-hidden>
              <div className="h-2 w-24 rounded-full bg-slate-200 sm:h-2.5 sm:w-28" />
              <div className="h-1.5 w-16 rounded-full bg-slate-100 sm:w-20" />
            </div>
          </div>

          <p className="border-l-[3px] border-[hsl(var(--logo-from))] pl-3 text-left leading-tight tracking-tight sm:pl-3.5">
            <span className="block text-base font-semibold text-slate-800 sm:text-lg">
              {primaryLine}
            </span>
            <span className="mt-0.5 block text-base font-bold italic text-[hsl(var(--logo-from))] sm:text-lg md:text-xl">
              {secondaryLine}
            </span>
          </p>

          <div className="mt-auto grid grid-cols-2 gap-2 sm:gap-2.5" aria-hidden>
            <div className="overflow-hidden rounded-lg bg-white ring-1 ring-slate-200/80 sm:rounded-xl">
              <div className="aspect-[4/3] bg-gradient-to-br from-slate-100 via-slate-50 to-[hsl(var(--logo-from)/0.08)]" />
              <div className="space-y-1.5 p-2 sm:p-2.5">
                <div className="h-1.5 w-3/4 max-w-[4.5rem] rounded-full bg-slate-200" />
                <div className="h-1.5 w-8 rounded-full bg-[hsl(var(--logo-from)/0.35)]" />
              </div>
            </div>
            <div className="overflow-hidden rounded-lg bg-white ring-1 ring-slate-200/80 sm:rounded-xl">
              <div className="aspect-[4/3] bg-gradient-to-br from-[hsl(var(--logo-from)/0.12)] via-slate-50 to-slate-100" />
              <div className="space-y-1.5 p-2 sm:p-2.5">
                <div className="h-1.5 w-3/4 max-w-[4.5rem] rounded-full bg-slate-200" />
                <div className="h-1.5 w-8 rounded-full bg-[hsl(var(--logo-from)/0.35)]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
