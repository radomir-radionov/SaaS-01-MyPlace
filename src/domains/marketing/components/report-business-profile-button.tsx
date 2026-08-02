"use client";

import * as React from "react";
import { Flag } from "lucide-react";
import { useTranslations } from "next-intl";

import { ReportContentDialog } from "@/domains/marketing/components/report-content-dialog";
import { cn } from "@/shared/lib/utils";

type ReportBusinessProfileButtonProps = Readonly<{
  businessSlug: string;
  className?: string;
}>;

export function ReportBusinessProfileButton({
  businessSlug,
  className,
}: ReportBusinessProfileButtonProps) {
  const t = useTranslations("report");
  const [open, setOpen] = React.useState(false);
  const label = t("reportBusinessPage");

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "business-btn-secondary flex h-10 w-10 shrink-0 items-center justify-center rounded-lg !p-0",
          className,
        )}
        aria-label={label}
        title={label}
      >
        <Flag className="h-4 w-4" aria-hidden />
      </button>
      {/* Mount dialog only when open — Radix + auth branch useIds must not run during SSR/hydration. */}
      {open ? (
        <ReportContentDialog
          open={open}
          onOpenChange={setOpen}
          title={label}
          target={{
            targetType: "business_profile",
            businessSlug,
          }}
        />
      ) : null}
    </>
  );
}
