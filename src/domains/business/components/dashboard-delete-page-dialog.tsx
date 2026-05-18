"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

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
        <DialogHeader className="space-y-3 px-6 pt-6 text-left">
          <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Trash2 className="size-5" aria-hidden />
          </div>
          <DialogTitle>{t("deletePageDialogTitle")}</DialogTitle>
          <DialogDescription>
            {pageName
              ? t("deletePageDialogDescription", { name: pageName })
              : null}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 border-t bg-muted/30 px-6 py-4 sm:gap-2">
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
