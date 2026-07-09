"use client";

import * as React from "react";
import { Flag } from "lucide-react";
import { useTranslations } from "next-intl";

import { ReportContentDialog } from "@/domains/marketing/components/report-content-dialog";
import { cn } from "@/shared/lib/utils";

type ReportMessageButtonProps = Readonly<{
  conversationId: string;
  messageId: number;
  className?: string;
}>;

export function ReportMessageButton({
  conversationId,
  messageId,
  className,
}: ReportMessageButtonProps) {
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
        {t("reportMessage")}
      </button>
      <ReportContentDialog
        open={open}
        onOpenChange={setOpen}
        title={t("reportMessage")}
        target={{
          targetType: "message",
          conversationId,
          messageId,
        }}
      />
    </>
  );
}
