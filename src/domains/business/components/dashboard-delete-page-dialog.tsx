"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  dashboardDialogHeaderClass,
  dashboardDialogInsetXClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";

type DashboardDeletePageDialogProps = Readonly<{
  open: boolean;
  pageName: string | null;
  isDeleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}>;

export function DashboardDeletePageDialog({
  open,
  pageName,
  isDeleting,
  onOpenChange,
  onConfirm,
}: DashboardDeletePageDialogProps) {
  const t = useTranslations("dashboard.pages");

  function handleOpenChange(next: boolean) {
    if (isDeleting) return;
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0 sm:rounded-xl">
        <DialogHeader className={cn("space-y-3 text-left", dashboardDialogHeaderClass)}>
          <DialogTitle>{t("deletePageDialogTitle")}</DialogTitle>
          <DialogDescription>
            {pageName
              ? t("deletePageDialogDescription", { name: pageName })
              : null}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className={cn("gap-2 border-t bg-muted/30 py-4 sm:gap-2", dashboardDialogInsetXClass)}>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isDeleting}
          >
            {t("deletePageDialogCancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onConfirm}
            disabled={isDeleting || !pageName}
          >
            {isDeleting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                {t("deletingPage")}
              </>
            ) : (
              t("deletePageDialogConfirm")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
