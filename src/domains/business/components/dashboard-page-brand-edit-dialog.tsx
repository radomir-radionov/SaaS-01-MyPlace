"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { DashboardDialogImageAttachField } from "@/domains/business/components/dashboard-dialog-image-attach-field";
import { dashboardDialogPrimaryButtonClass } from "@/domains/business/components/dashboard-dialog-styles";
import type { BusinessBrandDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { useUploadPortfolioImage } from "@/domains/business/mutations/use-upload-portfolio-image";
import { portfolioImageFileError } from "@/domains/business/portfolio-image-constants";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

type BrandImageField = keyof BusinessBrandDraft;

type DashboardPageBrandEditDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessId: number;
  previewOnly?: boolean;
  draft: BusinessBrandDraft;
  onDraftChange: (draft: BusinessBrandDraft) => void;
  onSave: (draft: BusinessBrandDraft) => Promise<void>;
  isSaving: boolean;
}>;

function DashboardPageBrandEditForm({
  onOpenChange,
  businessId,
  previewOnly = false,
  draft,
  onDraftChange,
  onSave,
  isSaving,
}: Omit<DashboardPageBrandEditDialogProps, "open">) {
  const t = useTranslations("dashboard.pages.workspace");
  const uploadImage = useUploadPortfolioImage(businessId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [local, setLocal] = useState(draft);
  const [pendingField, setPendingField] = useState<BrandImageField | null>(null);
  const [uploadingField, setUploadingField] = useState<BrandImageField | null>(null);

  function openFilePicker(field: BrandImageField) {
    if (previewOnly) {
      toast.info(t("previewSaveNotice"));
      return;
    }
    setPendingField(field);
    fileInputRef.current?.click();
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    const field = pendingField;
    setPendingField(null);
    if (!file || field == null) return;

    const fileError = portfolioImageFileError(file);
    if (fileError === "invalidType") {
      toast.error(t("portfolioImageInvalidType"));
      return;
    }
    if (fileError === "tooLarge") {
      toast.error(t("portfolioImageTooLarge"));
      return;
    }

    setUploadingField(field);
    try {
      const publicUrl = await uploadImage.mutateAsync(file);
      setLocal((s) => ({ ...s, [field]: publicUrl }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("portfolioImageUploadError"));
    } finally {
      setUploadingField(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onDraftChange(local);
    await onSave(local);
    onOpenChange(false);
  }

  const isBusy = isSaving || uploadImage.isPending || uploadingField != null;

  return (
    <form onSubmit={(e) => void handleSubmit(e)}>
      <DialogHeader>
        <DialogTitle>{t("sectionBrand")}</DialogTitle>
      </DialogHeader>
      <p className="text-sm text-muted-foreground">{t("brandDialogHint")}</p>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        disabled={isBusy}
        onChange={(e) => void handleFileChange(e)}
      />
      <div className="grid gap-4 py-4">
        <DashboardDialogImageAttachField
          variant="logo"
          label={t("logoLabel")}
          labelId="brand-logo-label"
          imageUrl={local.logo}
          disabled={isBusy}
          isUploading={uploadingField === "logo"}
          onAttach={() => openFilePicker("logo")}
        />
        <DashboardDialogImageAttachField
          variant="banner"
          label={t("bannerLabel")}
          labelId="brand-banner-label"
          imageUrl={local.banner}
          disabled={isBusy}
          isUploading={uploadingField === "banner"}
          onAttach={() => openFilePicker("banner")}
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isBusy}>
          {t("cancel")}
        </Button>
        <Button
          type="submit"
          variant="outline"
          className={dashboardDialogPrimaryButtonClass}
          disabled={isBusy}
        >
          {isSaving ? t("saving") : t("saveSection")}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DashboardPageBrandEditDialog({
  open,
  onOpenChange,
  draft,
  ...formProps
}: DashboardPageBrandEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-x-hidden overflow-y-auto sm:max-w-md">
        {open ? (
          <DashboardPageBrandEditForm
            key={`${draft.logo}\0${draft.banner}`}
            onOpenChange={onOpenChange}
            draft={draft}
            {...formProps}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
