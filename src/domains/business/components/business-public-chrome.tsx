"use client";

import { ArrowLeft, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { AppLogo } from "@/shared/components/app-logo";

export type BusinessPublicChromeProps = {
  onShare: () => void;
  showBack?: boolean;
  backHref?: string;
  backLabel?: string;
};

const backButtonClassName =
  "business-btn-secondary flex shrink-0 items-center gap-2 !px-3 !py-2";

export function BusinessPublicChrome({
  onShare,
  showBack = false,
  backHref,
  backLabel,
}: BusinessPublicChromeProps) {
  const t = useTranslations("business");
  const router = useRouter();
  const label = backLabel ?? t("back");

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center border-b border-brand-border bg-white/80 backdrop-blur-md">
      <nav className="flex h-16 w-full max-w-app items-center justify-between px-4 sm:px-6">
      <AppLogo labelClassName="hidden sm:block" />

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onShare}
          className="business-btn-secondary flex shrink-0 items-center gap-2 !px-4 !py-2"
        >
          <Share2 className="size-4" />
          <span className="hidden sm:inline">{t("share")}</span>
        </button>
        {showBack ? (
          backHref ? (
            <Link href={backHref} className={backButtonClassName}>
              <ArrowLeft className="size-4" />
              <span className="max-w-[9rem] truncate sm:max-w-none">{label}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => router.back()}
              className={backButtonClassName}
            >
              <ArrowLeft className="size-4" />
              <span>{label}</span>
            </button>
          )
        ) : null}
        </div>
      </nav>
    </header>
  );
}
