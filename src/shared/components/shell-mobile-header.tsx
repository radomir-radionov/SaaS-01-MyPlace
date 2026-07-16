import type { ReactNode } from "react";

import { AppLogo } from "@/shared/components/app-logo";
import { cn } from "@/shared/lib/utils";

export const shellMobileHeaderOuterClassName =
  "sticky top-0 z-40 flex h-16 shrink-0 items-center border-b border-border bg-card px-3 lg:hidden";

export const shellMobileHeaderInnerClassName =
  "flex h-10 w-full min-w-0 flex-nowrap items-center gap-1 rounded-xl border border-border/60 bg-card px-1 shadow-xs";

export const shellMobileHeaderBrandLogoProps = {
  showLabel: false as const,
  className: "shrink-0",
  iconWrapperClassName: "flex size-8 items-center justify-center",
};

type ShellMobileHeaderChromeProps = Readonly<{
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}>;

/** Outer h-16 shell bar with the home-style inner pill container. */
export function ShellMobileHeaderChrome({
  children,
  className,
  innerClassName,
}: ShellMobileHeaderChromeProps) {
  return (
    <div className={cn(shellMobileHeaderOuterClassName, className)}>
      <div className={cn(shellMobileHeaderInnerClassName, innerClassName)}>
        {children}
      </div>
    </div>
  );
}

export function ShellMobileHeaderBrandLogo() {
  return <AppLogo {...shellMobileHeaderBrandLogoProps} />;
}

type ShellMobileHeaderBrandMenuProps = Readonly<{
  menuSlot: ReactNode;
}>;

/** Logo + menu mobile header for shell pages without a page-owned toolbar. */
export function ShellMobileHeaderBrandMenu({ menuSlot }: ShellMobileHeaderBrandMenuProps) {
  return (
    <ShellMobileHeaderChrome>
      <ShellMobileHeaderBrandLogo />
      <div className="min-w-0 flex-1" aria-hidden />
      <div className="shrink-0">{menuSlot}</div>
    </ShellMobileHeaderChrome>
  );
}
