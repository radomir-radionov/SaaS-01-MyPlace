"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { BusinessCategorySelect } from "@/domains/business/components/business-category-select";
import {
  dashboardDialogFormStackClass,
  dashboardDialogHeaderClass,
  dashboardDialogBodyScrollClass,
  dashboardDialogInsetXClass,
  dashboardDialogFooterClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import type { BusinessBasicsDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { BusinessAddressLocationPicker } from "@/domains/business/components/business-address-location-picker";
import { BUSINESS_DESCRIPTION_MAX_LENGTH } from "@/domains/business/schemas";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { cn } from "@/shared/lib/utils";

type DashboardPageBasicsEditDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  draft: BusinessBasicsDraft;
  onDraftChange: (draft: BusinessBasicsDraft) => void;
  onSave: (draft: BusinessBasicsDraft) => Promise<void>;
  isSaving: boolean;
}>;

function DashboardPageBasicsEditForm({
  slug,
  draft,
  onDraftChange,
  onSave,
  onOpenChange,
  isSaving,
}: Omit<DashboardPageBasicsEditDialogProps, "open">) {
  const t = useTranslations("dashboard.pages.workspace");
  const [local, setLocal] = useState(draft);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onDraftChange(local);
    await onSave(local);
    onOpenChange(false);
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex max-h-[90vh] min-h-0 flex-col overflow-hidden"
    >
      <DialogHeader className={dashboardDialogHeaderClass}>
        <DialogTitle>{t("sectionBasics")}</DialogTitle>
      </DialogHeader>
      <div className={cn(dashboardDialogBodyScrollClass, dashboardDialogInsetXClass)}>
        <div className={dashboardDialogFormStackClass}>
          <div className="grid gap-2">
            <Label>{t("nameLabel")}</Label>
            <Input
              value={local.name}
              onChange={(e) => setLocal((s) => ({ ...s, name: e.target.value }))}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label>{t("slugLabel")}</Label>
            <Input value={slug} readOnly disabled className="bg-muted" />
            <p className="text-xs text-muted-foreground">
              {t("slugHint", { slug })}
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="page-category">{t("categoryLabel")}</Label>
            <BusinessCategorySelect
              id="page-category"
              value={local.category}
              onValueChange={(category) =>
                setLocal((s) => ({ ...s, category }))
              }
              aria-label={t("categoryLabel")}
              placeholder={t("categoryPlaceholder")}
            />
          </div>
          <div className="grid gap-2">
            <Label>{t("descriptionLabel")}</Label>
            <Textarea
              value={local.description}
              onChange={(e) =>
                setLocal((s) => ({ ...s, description: e.target.value }))
              }
              maxLength={BUSINESS_DESCRIPTION_MAX_LENGTH}
              rows={4}
            />
          </div>
          <div className="grid gap-2 pb-1">
            <Label htmlFor="page-address">{t("addressLabel")}</Label>
            <BusinessAddressLocationPicker
              id="page-address"
              value={local.address}
              onChange={(address) =>
                setLocal((s) => ({ ...s, address }))
              }
              disabled={isSaving}
            />
          </div>
        </div>
      </div>
      <DialogFooter className={dashboardDialogFooterClass}>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
        >
          {t("cancel")}
        </Button>
        <Button
          type="submit"
          variant="gradient"
          disabled={isSaving}
        >
          {isSaving ? t("saving") : t("saveSection")}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DashboardPageBasicsEditDialog({
  open,
  onOpenChange,
  ...formProps
}: DashboardPageBasicsEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-w-lg gap-0 overflow-hidden p-0")}>
        {open ? (
          <DashboardPageBasicsEditForm
            key="editing"
            onOpenChange={onOpenChange}
            {...formProps}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
