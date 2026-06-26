"use client";

import type {ReactNode} from "react";
import {useTranslations} from "next-intl";

import {Button} from "@/shared/components/ui/button";
import {Link} from "@/shared/i18n/navigation";
import {aboutCtaButtonClass} from "@/domains/marketing/components/about-layout";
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
    <div className="group rounded-xl border border-slate-100 bg-white p-4 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-slate-200 hover:shadow-lg hover:shadow-slate-300/20 sm:rounded-2xl sm:p-5 md:p-6">
      <div className="relative mb-4 flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 transition-[border-color,box-shadow] duration-200 ease-out group-hover:border-[hsl(var(--logo-from)/0.35)] group-hover:shadow-[var(--shadow-logo)] sm:mb-5 sm:h-11 sm:w-11 sm:rounded-2xl">
        <span
          className="brand-logo-gradient pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 ease-out group-hover:opacity-100"
          aria-hidden
        />
        <span className="relative z-10 transition-colors duration-200 ease-out group-hover:text-white [&_svg]:transition-colors [&_svg]:duration-200 group-hover:[&_svg]:text-white">
          {icon}
        </span>
      </div>
      <h3 className="mb-2 text-base font-bold text-slate-900 group-hover:bg-gradient-to-r group-hover:from-[hsl(var(--logo-from))] group-hover:to-[hsl(var(--logo-to))] group-hover:bg-clip-text group-hover:text-transparent sm:mb-2.5 sm:text-lg">
        {title}
      </h3>
      <p className="text-sm leading-relaxed text-slate-500 sm:text-base">{description}</p>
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
            <AboutCtaBandCard key={item.buttonHref} {...item} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutFooter() {
  const tc = useTranslations("common");

  return (
    <footer className="border-t border-slate-100 bg-slate-50 py-5 sm:py-6">
      <div className="mx-auto w-full max-w-full px-4 text-center text-xs text-slate-500 sm:px-6 sm:text-sm">
        <p>{tc("footer.copyright")}</p>
      </div>
    </footer>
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
      <div className="relative flex min-h-[160px] w-full flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br from-slate-50 via-white to-price/[0.08] ring-1 ring-inset ring-slate-900/[0.06] sm:min-h-[200px] sm:rounded-[18px] md:min-h-[220px] lg:min-h-[240px]">
        <div className="flex items-center gap-1.5 border-b border-slate-200/80 bg-white/60 px-3 py-2 sm:gap-2 sm:px-4 sm:py-2.5">
          <span className="size-2 rounded-full bg-red-400/90 sm:size-2.5" aria-hidden />
          <span className="size-2 rounded-full bg-amber-400/90 sm:size-2.5" aria-hidden />
          <span className="size-2 rounded-full bg-emerald-400/90 sm:size-2.5" aria-hidden />
          <span className="ml-1.5 truncate text-[10px] font-medium text-slate-400 sm:ml-2 sm:text-xs">
            {caption}
          </span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-4 py-5 text-center sm:gap-2 sm:px-6 sm:py-7 md:px-8 md:py-8">
          <p className="max-w-[16rem] text-balance text-base font-bold tracking-tight text-slate-900 sm:max-w-none sm:text-lg md:text-xl">
            {primaryLine}
          </p>
          <p className="marketing-hero-highlight max-w-[14rem] text-balance text-sm font-semibold sm:max-w-none sm:text-base md:text-lg">
            {secondaryLine}
          </p>
        </div>
      </div>
    </div>
  );
}
