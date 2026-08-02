"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import {
  popupDialogContentClass,
  popupDialogFooterActionsClass,
  popupDialogFooterClass,
  popupDialogHeaderClass,
  popupDialogMessageClass,
} from "@/shared/components/ui/popup-layout";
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
      <DialogContent className={cn("max-w-md rounded-xl", popupDialogContentClass)}>
        <DialogHeader className={popupDialogHeaderClass}>
          <DialogTitleRow>
            <DialogTitle>{t("deletePageDialogTitle")}</DialogTitle>
          </DialogTitleRow>
        </DialogHeader>
        {pageName ? (
          <DialogDescription className={popupDialogMessageClass}>
            {t("deletePageDialogDescription", { name: pageName })}
          </DialogDescription>
        ) : null}
        <DialogFooter
          className={cn(popupDialogFooterClass, popupDialogFooterActionsClass)}
        >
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
