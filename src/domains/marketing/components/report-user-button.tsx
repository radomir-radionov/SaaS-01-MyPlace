"use client";

import * as React from "react";
import { Flag } from "lucide-react";
import { useTranslations } from "next-intl";

import { ReportContentDialog } from "@/domains/marketing/components/report-content-dialog";
import { cn } from "@/shared/lib/utils";

type ReportUserButtonProps = Readonly<{
  userId: string;
  conversationId: string;
  className?: string;
}>;

export function ReportUserButton({
  userId,
  conversationId,
  className,
}: ReportUserButtonProps) {
  const t = useTranslations("report");
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground",
          className,
        )}
      >
        <Flag className="size-3" aria-hidden />
        {t("reportUser")}
      </button>
      <ReportContentDialog
        open={open}
        onOpenChange={setOpen}
        title={t("reportUser")}
        target={{
          targetType: "user",
          userId,
          conversationId,
        }}
      />
    </>
  );
}
