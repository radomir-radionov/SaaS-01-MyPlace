"use client";

import type {ReactNode} from "react";
import {useTranslations} from "next-intl";

import {Button} from "@/shared/components/ui/button";
import {Link} from "@/shared/i18n/navigation";
import {cn} from "@/shared/lib/utils";

/** Single-color hero emphasis (teal). Do not use gradient text utilities here. */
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
    <div className="group rounded-2xl border border-slate-100 bg-white p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/5">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-accent/5 transition-transform duration-300 group-hover:scale-110">
        {icon}
      </div>
      <h3 className="mb-3 text-xl font-bold text-slate-900 transition-colors group-hover:text-accent">
        {title}
      </h3>
      <p className="leading-relaxed text-slate-500">{description}</p>
    </div>
  );
}

export function AboutCtaBand({
  compact = false,
  title,
  subtitle,
  buttonLabel,
  buttonHref,
}: Readonly<{
  compact?: boolean;
  title: string;
  subtitle: string;
  buttonLabel: string;
  buttonHref: string;
}>) {
  return (
    <section
      className={cn(
        "border-t border-accent/15 bg-gradient-to-b from-accent/[0.07] via-white to-secondary/30",
        compact ? "py-10" : "py-16 md:py-20",
      )}
    >
      <div
        className={cn(
          "mx-auto text-center",
          compact ? "px-0" : "container px-4",
        )}
      >
        <h2 className="mb-4 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
          {title}
        </h2>
        <p className="mx-auto mb-8 max-w-2xl text-lg leading-relaxed text-slate-600 md:mb-10 md:text-xl">
          {subtitle}
        </p>
        <Button
          size="lg"
          className="h-14 rounded-full bg-primary px-10 text-lg shadow-lg shadow-primary/20 hover:bg-primary/90"
          asChild
        >
          <Link href={buttonHref}>{buttonLabel}</Link>
        </Button>
      </div>
    </section>
  );
}

export function AboutFooter() {
  const tc = useTranslations("common");

  return (
    <footer className="border-t border-slate-100 bg-slate-50 py-8">
      <div className="mx-auto flex w-full max-w-full flex-col gap-6 px-4 text-sm text-slate-500 sm:px-6 md:flex-row md:items-center md:justify-between">
        <p className="text-left">{tc("footer.copyright")}</p>
        <div className="flex flex-wrap justify-end gap-6">
          <Link href="/" className="hover:text-slate-900">
            {tc("nav.home")}
          </Link>
          <a href="#" className="hover:text-slate-900">
            {tc("footer.privacy")}
          </a>
          <a href="#" className="hover:text-slate-900">
            {tc("footer.terms")}
          </a>
          <a href="#" className="hover:text-slate-900">
            {tc("footer.support")}
          </a>
        </div>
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
    <div className="relative z-10 w-full rounded-[28px] border border-slate-200/80 bg-white/70 p-3 shadow-2xl shadow-accent/15 backdrop-blur-md sm:p-4">
      <div className="relative flex min-h-[280px] w-full flex-col justify-between overflow-hidden rounded-[22px] bg-gradient-to-br from-slate-50 via-white to-accent/[0.08] ring-1 ring-inset ring-slate-900/[0.06] sm:min-h-[320px] min-[1600px]:min-h-[360px]">
        <div className="flex items-center gap-2 border-b border-slate-200/80 bg-white/60 px-4 py-3 sm:px-5">
          <span className="size-2.5 rounded-full bg-red-400/90" aria-hidden />
          <span className="size-2.5 rounded-full bg-amber-400/90" aria-hidden />
          <span className="size-2.5 rounded-full bg-emerald-400/90" aria-hidden />
          <span className="ml-2 truncate text-xs font-medium text-slate-400">
            {caption}
          </span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center sm:gap-5 sm:px-10 sm:py-14 min-[1600px]:flex-row min-[1600px]:items-center min-[1600px]:gap-3">
          <p className="text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl xl:text-[3.25rem] xl:leading-[1.1]">
            {primaryLine}
          </p>
          <span
            className="hidden min-[1600px]:inline text-2xl font-semibold text-slate-300 xl:text-3xl"
            aria-hidden
          >
            ·
          </span>
          <p className="marketing-hero-highlight text-balance text-xl font-semibold sm:text-2xl lg:text-3xl min-[1600px]:shrink-0">
            {secondaryLine}
          </p>
        </div>
      </div>
    </div>
  );
}
