"use client";

import type { ReactNode } from "react";
import { ArrowLeft, Share2 } from "lucide-react";
import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/shared/i18n/navigation";
import { AppLogo } from "@/shared/components/app-logo";
import { navigateBack } from "@/shared/lib/history-back";
import { cn } from "@/shared/lib/utils";

export type BusinessPublicChromeProps = {
  showBack?: boolean;
  /** Used only when browser history has no prior in-app page. */
  backFallbackHref?: string;
  backLabel?: string;
  onShareClick?: () => void;
  shareLabel?: string;
  /** Extra header actions (e.g. report) shown before account. */
  actions?: ReactNode;
  account?: ReactNode;
};

const backButtonClassName =
  "business-btn-secondary flex shrink-0 items-center gap-2 !px-2 !py-2 min-[375px]:!px-3";

const iconButtonClassName =
  "business-btn-secondary relative flex h-10 w-10 shrink-0 items-center justify-center !p-0";

export function BusinessPublicChrome({
  showBack = false,
  backFallbackHref = "/",
  backLabel,
  onShareClick,
  shareLabel,
  actions,
  account,
}: BusinessPublicChromeProps) {
  const t = useTranslations("business");
  const router = useRouter();
  const label = backLabel ?? t("back");
  const shareActionLabel = shareLabel ?? t("share");
  const showShare = onShareClick != null;

  const handleBack = useCallback(() => {
    navigateBack(router, backFallbackHref);
  }, [router, backFallbackHref]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center border-b border-brand-border bg-white/80 backdrop-blur-md">
      <nav className="flex h-16 w-full min-w-0 max-w-app items-center justify-between gap-2 px-2.5 min-[375px]:px-4 sm:px-6">
        <AppLogo labelClassName="hidden sm:block" />

        <div className="flex min-w-0 shrink items-center gap-1.5 min-[375px]:gap-2 sm:gap-3">
          {showShare ? (
            <button
              type="button"
              onClick={onShareClick}
              className={iconButtonClassName}
              aria-label={shareActionLabel}
              title={shareActionLabel}
            >
              <Share2 className="size-4" aria-hidden />
            </button>
          ) : null}

          {actions ? (
            <div className="flex shrink-0 items-center gap-1.5">{actions}</div>
          ) : null}

          {account ? (
            <div className="flex shrink-0 items-center">{account}</div>
          ) : null}

          {showBack ? (
            <button
              type="button"
              onClick={handleBack}
              className={cn(backButtonClassName)}
              aria-label={label}
            >
              <ArrowLeft className="size-4 shrink-0" />
              <span className="hidden max-w-[9rem] truncate min-[375px]:inline sm:max-w-none">
                {label}
              </span>
            </button>
          ) : null}
        </div>
      </nav>
    </header>
  );
}
