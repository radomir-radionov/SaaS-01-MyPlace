"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type SiteLegalFooterProps = Readonly<{
  className?: string;
  compact?: boolean;
}>;

export function SiteLegalFooter({
  className,
  compact = false,
}: SiteLegalFooterProps) {
  const tc = useTranslations("common");
  const year = new Date().getFullYear();

  return (
    <footer
      className={cn(
        compact
          ? "border-t border-border/60 py-4 text-xs text-muted-foreground"
          : "border-t border-slate-100 bg-slate-50 py-5 text-xs text-slate-500 sm:py-6 sm:text-sm",
        className,
      )}
    >
      <div
        className={cn(
          "mx-auto flex w-full max-w-7xl flex-col items-center gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6",
          compact ? "max-w-full" : null,
        )}
      >
        <nav
          aria-label={tc("footer.legalNav")}
          className="inline-flex flex-wrap items-center justify-center gap-x-3 sm:justify-start"
        >
          <Link
            href="/privacy"
            className="font-medium text-foreground/80 underline-offset-4 hover:text-foreground hover:underline"
          >
            {tc("footer.privacy")}
          </Link>
          <span aria-hidden className="text-muted-foreground/50">
            ·
          </span>
          <Link
            href="/terms"
            className="font-medium text-foreground/80 underline-offset-4 hover:text-foreground hover:underline"
          >
            {tc("footer.terms")}
          </Link>
          <span aria-hidden className="text-muted-foreground/50">
            ·
          </span>
          <Link
            href="/help/contact"
            className="font-medium text-foreground/80 underline-offset-4 hover:text-foreground hover:underline"
          >
            {tc("footer.support")}
          </Link>
        </nav>
        <p className="m-0 text-center text-muted-foreground sm:text-right">
          {tc("footer.copyright", { year })}
        </p>
      </div>
    </footer>
  );
}
