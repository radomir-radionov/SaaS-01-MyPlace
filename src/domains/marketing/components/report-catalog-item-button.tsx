"use client";

import * as React from "react";
import { Flag } from "lucide-react";
import { useTranslations } from "next-intl";

import { ReportContentDialog } from "@/domains/marketing/components/report-content-dialog";
import { cn } from "@/shared/lib/utils";

type ReportCatalogItemButtonProps = Readonly<{
  kind: "product" | "service";
  itemId: number;
  className?: string;
}>;

export function ReportCatalogItemButton({
  kind,
  itemId,
  className,
}: ReportCatalogItemButtonProps) {
  const t = useTranslations("report");
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
          className,
        )}
      >
        <Flag className="size-3.5" aria-hidden />
        {t("reportCatalogItem")}
      </button>
      {open ? (
        <ReportContentDialog
          open={open}
          onOpenChange={setOpen}
          title={t("reportCatalogItem")}
          target={{
            targetType: kind,
            itemId,
          }}
        />
      ) : null}
    </>
  );
}
