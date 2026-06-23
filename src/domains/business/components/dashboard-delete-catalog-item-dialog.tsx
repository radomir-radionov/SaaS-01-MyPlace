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
  popupDialogFooterClass,
  popupDialogHeaderClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

type DashboardDeleteCatalogItemDialogProps = Readonly<{
  open: boolean;
  itemName: string | null;
  isDeleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}>;

export function DashboardDeleteCatalogItemDialog({
  open,
  itemName,
  isDeleting,
  onOpenChange,
  onConfirm,
}: DashboardDeleteCatalogItemDialogProps) {
  const t = useTranslations("dashboard.pages.workspace");

  function handleOpenChange(next: boolean) {
    if (isDeleting) return;
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={cn("max-w-md sm:rounded-xl", popupDialogContentClass)}>
        <DialogHeader className={popupDialogHeaderClass}>
          <DialogTitleRow>
            <DialogTitle>{t("deleteItemDialogTitle")}</DialogTitle>
          </DialogTitleRow>
          <DialogDescription>
            {itemName
              ? t("deleteItemDialogDescription", { name: itemName })
              : null}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className={cn(popupDialogFooterClass, "sm:gap-2")}>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isDeleting}
          >
            {t("deleteItemDialogCancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={onConfirm}
            disabled={isDeleting || !itemName}
          >
            {isDeleting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                {t("deletingItem")}
              </>
            ) : (
              t("deleteItem")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
