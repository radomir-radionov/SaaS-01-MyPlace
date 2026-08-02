"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { DashboardDialogImageAttachField } from "@/domains/business/components/dashboard-dialog-image-attach-field";
import {
  dashboardDialogBodyScrollClass,
  dashboardDialogFooterActionsClass,
  dashboardDialogFooterClass,
  dashboardDialogFormStackBottomClass,
  dashboardDialogHeaderClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import type { BusinessBrandDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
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
import { popupDialogContentClass } from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

type BrandImageField = keyof BusinessBrandDraft;

type DashboardPageBrandEditDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  field: BrandImageField;
  businessId: number;
  previewOnly?: boolean;
  draft: BusinessBrandDraft;
  onDraftChange: (draft: BusinessBrandDraft) => void;
  onSave: (draft: BusinessBrandDraft) => Promise<void>;
  isSaving: boolean;
}>;

function DashboardPageBrandEditForm({
  field,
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
  const [imageUrl, setImageUrl] = useState(() =>
    field === "logo" ? draft.logo : draft.banner,
  );
  const [isUploading, setIsUploading] = useState(false);

  function openFilePicker() {
    if (previewOnly) {
      toast.info(t("previewSaveNotice"));
      return;
    }
    fileInputRef.current?.click();
  }

  function clearImage() {
    if (previewOnly) {
      toast.info(t("previewSaveNotice"));
      return;
    }
    setImageUrl("");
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
      setImageUrl(publicUrl);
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
    const next =
      field === "logo"
        ? { ...draft, logo: imageUrl }
        : { ...draft, banner: imageUrl };
    onDraftChange(next);
    await onSave(next);
    onOpenChange(false);
  }

  const isBusy = isSaving || uploadImage.isPending || isUploading;
  const title = field === "logo" ? t("logoLabel") : t("bannerLabel");
  const labelId = `brand-${field}-label`;

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex max-h-[90vh] min-h-0 flex-col overflow-hidden"
    >
      <DialogHeader className={dashboardDialogHeaderClass}>
        <DialogTitleRow>
          <DialogTitle>{title}</DialogTitle>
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
      <div
        className={cn(
          dashboardDialogBodyScrollClass,
          dashboardDialogFormStackBottomClass,
        )}
      >
        <DashboardDialogImageAttachField
          variant={field === "logo" ? "logo" : "banner"}
          label={title}
          labelId={labelId}
          showLabel={false}
          imageUrl={imageUrl}
          disabled={isBusy}
          isUploading={isUploading}
          onAttach={openFilePicker}
          onRemove={imageUrl.trim() ? clearImage : undefined}
          changeLabel={t("itemImageChange")}
          removeLabel={t("itemImageRemove")}
        />
      </div>
      <DialogFooter
        className={cn(dashboardDialogFooterClass, dashboardDialogFooterActionsClass)}
      >
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isBusy}>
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

export function DashboardPageBrandEditDialog({
  open,
  onOpenChange,
  field,
  draft,
  ...formProps
}: DashboardPageBrandEditDialogProps) {
  const imageUrl = field === "logo" ? draft.logo : draft.banner;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-w-lg rounded-xl", popupDialogContentClass)}>
        <DashboardPageBrandEditForm
          key={`${field}\0${imageUrl}`}
          field={field}
          onOpenChange={onOpenChange}
          draft={draft}
          {...formProps}
        />
      </DialogContent>
    </Dialog>
  );
}
