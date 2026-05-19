"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import type { BusinessBrandDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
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

type DashboardPageBrandEditDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: BusinessBrandDraft;
  onDraftChange: (draft: BusinessBrandDraft) => void;
  onSave: (draft: BusinessBrandDraft) => Promise<void>;
  isSaving: boolean;
}>;

function DashboardPageBrandEditForm({
  onOpenChange,
  draft,
  onDraftChange,
  onSave,
  isSaving,
}: Omit<DashboardPageBrandEditDialogProps, "open">) {
  const t = useTranslations("dashboard.pages.workspace");
  const [local, setLocal] = useState(draft);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onDraftChange(local);
    await onSave(local);
    onOpenChange(false);
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)}>
          <DialogHeader>
            <DialogTitle>{t("sectionBrand")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-4">
            <div className="grid gap-2">
              <Label>{t("logoLabel")}</Label>
              <Input
                value={local.logo}
                onChange={(e) => setLocal((s) => ({ ...s, logo: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("bannerLabel")}</Label>
              <Input
                value={local.banner}
                onChange={(e) =>
                  setLocal((s) => ({ ...s, banner: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? t("saving") : t("saveSection")}
            </Button>
          </DialogFooter>
    </form>
  );
}

export function DashboardPageBrandEditDialog({
  open,
  onOpenChange,
  ...formProps
}: DashboardPageBrandEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        {open ? (
          <DashboardPageBrandEditForm
            key="editing"
            onOpenChange={onOpenChange}
            {...formProps}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
