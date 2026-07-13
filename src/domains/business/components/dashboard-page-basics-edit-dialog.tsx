"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { BusinessCategorySelect } from "@/domains/business/components/business-category-select";
import { BusinessLogoAvatar } from "@/domains/business/components/business-brand-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  dashboardDialogFormStackClass,
  dashboardDialogBodyScrollClass,
  dashboardDialogFooterClass,
  dashboardDialogHeaderClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import type {
  BusinessBasicsDraft,
  BusinessBrandDraft,
} from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import {
  popupDialogContentClass,
} from "@/shared/components/ui/popup-layout";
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
  businessId: number;
  previewOnly?: boolean;
  draft: BusinessBasicsDraft;
  brandDraft: BusinessBrandDraft;
  onDraftChange: (draft: BusinessBasicsDraft) => void;
  onSave: (draft: BusinessBasicsDraft, logo: string) => Promise<void>;
  isSaving: boolean;
}>;

function DashboardPageBasicsEditForm({
  slug,
  draft,
  brandDraft,
  onDraftChange,
  onSave,
  onOpenChange,
  isSaving,
}: Omit<DashboardPageBasicsEditDialogProps, "open" | "businessId" | "previewOnly">) {
  const t = useTranslations("dashboard.pages.workspace");
  const [local, setLocal] = useState(draft);
  const [logoUrl] = useState(brandDraft.logo);

  const isBusy = isSaving;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onDraftChange(local);
    await onSave(local, logoUrl);
    onOpenChange(false);
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex max-h-[90vh] min-h-0 flex-col overflow-hidden"
    >
      <DialogHeader className={dashboardDialogHeaderClass}>
        <DialogTitleRow>
          <DialogTitle>{t("sectionBasics")}</DialogTitle>
        </DialogTitleRow>
      </DialogHeader>
      <div className={dashboardDialogBodyScrollClass}>
        <div className={dashboardDialogFormStackClass}>
          <div className="grid gap-2">
            <Label id="basics-logo-label">{t("logoLabel")}</Label>
            <div
              className="relative size-[300px] min-h-[300px] min-w-[300px] shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-sm md:rounded-3xl"
              aria-labelledby="basics-logo-label"
            >
              {logoUrl.trim().length > 0 ? (
                <BusinessLogoAvatar
                  src={logoUrl}
                  name={local.name}
                  alt={local.name}
                  className="size-full object-cover"
                />
              ) : (
                <CatalogMediaPlaceholder
                  variant="business"
                  iconClassName="size-16 opacity-55 sm:size-20"
                />
              )}
            </div>
          </div>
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
              disabled={isBusy}
            />
          </div>
        </div>
      </div>
      <DialogFooter className={dashboardDialogFooterClass}>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={isBusy}
        >
          {t("cancel")}
        </Button>
        <Button
          type="submit"
          variant="gradient"
          disabled={isBusy}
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
  draft,
  brandDraft,
  ...formProps
}: DashboardPageBasicsEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-w-lg rounded-xl", popupDialogContentClass)}>
        <DashboardPageBasicsEditForm
          key={`${draft.name}\0${brandDraft.logo}`}
          onOpenChange={onOpenChange}
          draft={draft}
          brandDraft={brandDraft}
          {...formProps}
        />
      </DialogContent>
    </Dialog>
  );
}
