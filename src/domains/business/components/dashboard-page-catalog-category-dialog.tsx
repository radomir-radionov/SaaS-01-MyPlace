"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import type { CatalogueTab } from "@/domains/business/components/business-catalogue-utils";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

type DashboardPageCatalogCategoryDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: CatalogueTab;
  onSave: (name: string) => Promise<void>;
  isSaving: boolean;
}>;

export function DashboardPageCatalogCategoryDialog({
  open,
  onOpenChange,
  tab,
  onSave,
  isSaving,
}: DashboardPageCatalogCategoryDialogProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const [name, setName] = useState("");

  useEffect(() => {
    if (open) setName("");
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSave(name);
  }

  const title =
    tab === "services" ? t("newCategoryTitleServices") : t("newCategoryTitleProducts");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={(e) => void handleSubmit(e)}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2 py-4">
            <Label htmlFor="catalog-category-name">{t("categoryNameLabel")}</Label>
            <Input
              id="catalog-category-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("categoryNamePlaceholder")}
              autoFocus
              required
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={isSaving || !name.trim()}>
              {isSaving ? t("saving") : t("createCategory")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
