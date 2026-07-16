"use client";

import * as React from "react";
import { Flag } from "lucide-react";
import { useTranslations } from "next-intl";

import { ReportContentDialog } from "@/domains/marketing/components/report-content-dialog";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

type ReportUserButtonProps = Readonly<{
  userId: string;
  conversationId: string;
  className?: string;
  iconOnly?: boolean;
}>;

export function ReportUserButton({
  userId,
  conversationId,
  className,
  iconOnly = false,
}: ReportUserButtonProps) {
  const t = useTranslations("report");
  const [open, setOpen] = React.useState(false);

  return (
    <>
      {iconOnly ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn("size-9 shrink-0 text-muted-foreground", className)}
          onClick={() => setOpen(true)}
          aria-label={t("reportUser")}
        >
          <Flag className="size-4" aria-hidden />
        </Button>
      ) : (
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
      )}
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
