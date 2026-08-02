import { cn } from "@/shared/lib/utils";

/** Shared responsive typography and spacing for marketing /about. */
export const aboutHeroShellClass = "px-4 sm:px-2";

export const aboutHeroStackClass =
  "mx-auto flex w-full max-w-3xl flex-col items-center gap-8 sm:max-w-4xl sm:gap-10";

export const aboutHeroContentClass =
  "flex w-full flex-col items-center space-y-5 text-center sm:space-y-6";

export const aboutHeroMockupWrapClass =
  "relative flex w-full max-w-md justify-center sm:max-w-lg md:max-w-xl";

export const aboutHeroSectionClass =
  "overflow-hidden bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,hsl(var(--logo-from)/0.08),transparent_55%)] bg-gradient-to-b from-slate-50/90 to-white pb-8 pt-8 sm:pb-10 sm:pt-10 md:pt-12 lg:pb-12";

export const aboutHeroTitleClass =
  "mx-auto max-w-3xl text-pretty text-[1.75rem] font-bold leading-snug tracking-tight text-slate-900 sm:text-4xl sm:leading-tight md:text-[2.5rem] md:leading-[1.15]";

export const aboutHeroSubtitleClass =
  "mx-auto mt-3 max-w-xl text-pretty text-sm leading-relaxed text-slate-500 sm:mt-4 sm:text-base";

export const aboutCtaRowClass =
  "flex flex-col justify-center gap-2.5 sm:flex-row sm:gap-3";

export const aboutCtaRowMultiClass =
  "flex flex-col justify-center gap-2.5 md:flex-row md:flex-wrap md:gap-3";

export const aboutCtaButtonClass =
  "h-9 rounded-full px-5 text-sm sm:h-10 sm:px-6 sm:text-base";

export const aboutCtaButtonFullClass = cn(
  aboutCtaButtonClass,
  "w-full sm:w-auto",
);

export const aboutTrustRowClass =
  "flex items-center justify-center gap-4 pt-2 text-xs text-slate-400 sm:gap-6 sm:pt-3 sm:text-sm";

export const aboutTrustRowStackedClass =
  "flex flex-col items-center justify-center gap-2 pt-2 text-xs text-slate-400 sm:flex-row sm:gap-5 sm:pt-3 sm:text-sm";

export const aboutSectionTitleClass =
  "mb-2 text-xl font-bold text-slate-900 sm:mb-3 sm:text-2xl md:text-[1.75rem]";

export const aboutSectionSubtitleClass =
  "text-sm text-slate-500 sm:text-base";

export const aboutCtaIconClass = "ml-1.5 size-4 sm:ml-2 sm:size-[1.125rem]";

export const aboutFeatureIconClass = "size-6 sm:size-7";

export const aboutFeaturesGridClass =
  "grid gap-4 sm:gap-5 sm:grid-cols-2 md:grid-cols-3 md:gap-6";

export const aboutSectionShellClass = cn(
  "bg-white",
  "py-8 sm:py-10",
);

export const aboutSectionHeaderClass = "mx-auto mb-8 max-w-3xl text-center sm:mb-10 md:mb-12";
