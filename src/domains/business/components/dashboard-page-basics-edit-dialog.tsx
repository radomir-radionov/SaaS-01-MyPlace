"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { BusinessCategorySelect } from "@/domains/business/components/business-category-select";
import { DashboardDialogImageAttachField } from "@/domains/business/components/dashboard-dialog-image-attach-field";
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
import { useUploadPortfolioImage } from "@/domains/business/mutations/use-upload-portfolio-image";
import { portfolioImageFileError } from "@/domains/business/portfolio-image-constants";
import { ApiError } from "@/domains/business/queries/api-client";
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
  open,
  slug,
  businessId,
  previewOnly = false,
  draft,
  brandDraft,
  onDraftChange,
  onSave,
  onOpenChange,
  isSaving,
}: DashboardPageBasicsEditDialogProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const uploadImage = useUploadPortfolioImage(businessId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);
  const [local, setLocal] = useState(draft);
  const [logoUrl, setLogoUrl] = useState(brandDraft.logo);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setLocal(draft);
      setLogoUrl(brandDraft.logo);
    }
    wasOpenRef.current = open;
  }, [open, draft, brandDraft.logo]);

  const isBusy = isSaving || uploadImage.isPending || isUploading;

  function openFilePicker() {
    if (previewOnly) {
      toast.info(t("previewSaveNotice"));
      return;
    }
    fileInputRef.current?.click();
  }

  function clearLogo() {
    if (previewOnly) {
      toast.info(t("previewSaveNotice"));
      return;
    }
    setLogoUrl("");
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const fileError = portfolioImageFileError(file);
    if (fileError === "invalidType") {
      toast.error(t("portfolioImageInvalidType"));
      return;
    }
    if (fileError === "tooLarge") {
      toast.error(t("portfolioImageTooLarge"));
      return;
    }

    setIsUploading(true);
    try {
      const publicUrl = await uploadImage.mutateAsync(file);
      setLogoUrl(publicUrl);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONTENT_BLOCKED") {
        toast.error(t("contentBlocked"));
      } else if (
        err instanceof ApiError &&
        err.code === "CONTENT_MODERATION_UNAVAILABLE"
      ) {
        toast.error(t("contentModerationUnavailable"));
      } else {
        toast.error(
          err instanceof Error ? err.message : t("portfolioImageUploadError"),
        );
      }
    } finally {
      setIsUploading(false);
    }
  }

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
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        disabled={isBusy}
        onChange={(e) => void handleFileChange(e)}
      />
      <div className={dashboardDialogBodyScrollClass}>
        <div className={dashboardDialogFormStackClass}>
          <DashboardDialogImageAttachField
            variant="logo"
            label={t("logoLabel")}
            labelId="basics-logo-label"
            showLabel={false}
            imageUrl={logoUrl}
            disabled={isBusy}
            isUploading={isUploading}
            onAttach={openFilePicker}
            onRemove={logoUrl.trim() ? clearLogo : undefined}
            changeLabel={t("itemImageChange")}
            removeLabel={t("itemImageRemove")}
          />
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
          key={`${draft.name}\0${draft.category}\0${brandDraft.logo}`}
          open={open}
          onOpenChange={onOpenChange}
          draft={draft}
          brandDraft={brandDraft}
          {...formProps}
        />
      </DialogContent>
    </Dialog>
  );
}
