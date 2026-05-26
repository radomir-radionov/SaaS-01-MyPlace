"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import type { CatalogueTab } from "@/domains/business/components/business-catalogue-utils";
import { dashboardDialogPrimaryButtonClass } from "@/domains/business/components/dashboard-dialog-styles";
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

function DashboardPageCatalogCategoryForm({
  onOpenChange,
  tab,
  onSave,
  isSaving,
}: Omit<DashboardPageCatalogCategoryDialogProps, "open">) {
  const t = useTranslations("dashboard.pages.workspace");
  const [name, setName] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSave(name);
  }

  const title =
    tab === "services" ? t("newCategoryTitleServices") : t("newCategoryTitleProducts");

  return (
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
            <Button
              type="submit"
              variant="outline"
              className={dashboardDialogPrimaryButtonClass}
              disabled={isSaving || !name.trim()}
            >
              {isSaving ? t("saving") : t("createCategory")}
            </Button>
          </DialogFooter>
    </form>
  );
}

export function DashboardPageCatalogCategoryDialog({
  open,
  onOpenChange,
  tab,
  ...formProps
}: DashboardPageCatalogCategoryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open ? (
          <DashboardPageCatalogCategoryForm
            key={tab}
            onOpenChange={onOpenChange}
            tab={tab}
            {...formProps}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
