"use client";

import { Link2 } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { BusinessCategorySelect } from "@/domains/business/components/business-category-select";
import { DashboardDialogImageAttachField } from "@/domains/business/components/dashboard-dialog-image-attach-field";
import {
  dashboardDialogFormStackClass,
  dashboardDialogBodyScrollClass,
  dashboardDialogFooterActionsClass,
  dashboardDialogFooterClass,
  dashboardDialogFormStackBottomClass,
  dashboardDialogHeaderClass,
  dashboardDialogMessageClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import type {
  BusinessBasicsDraft,
  BusinessBrandDraft,
} from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { useUploadPortfolioImage } from "@/domains/business/mutations/use-upload-portfolio-image";
import { portfolioImageFileError } from "@/domains/business/portfolio-image-constants";
import { ApiError } from "@/domains/business/queries/api-client";
import { BUSINESS_DESCRIPTION_MAX_LENGTH } from "@/domains/business/schemas";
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
import { popupDialogContentClass } from "@/shared/components/ui/popup-layout";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { formatBelarusPhoneInput } from "@/domains/business/lib/belarus-phone-format";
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

function BasicsDialogSection({
  title,
  children,
  className,
}: Readonly<{
  title: string;
  children: ReactNode;
  className?: string;
}>) {
  return (
    <section
      className={cn(
        "space-y-3 rounded-xl border border-border/70 bg-muted/25 p-4",
        className,
      )}
    >
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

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
  const descriptionLength = local.description.length;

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
      <DialogDescription className={dashboardDialogMessageClass}>
        {t("basicsDialogHint")}
      </DialogDescription>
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
        <div className={cn(dashboardDialogFormStackClass, "gap-4")}>
          <div className="flex items-center gap-4 rounded-xl border border-border/70 bg-muted/25 p-4">
            <DashboardDialogImageAttachField
              variant="logo"
              logoDensity="compact"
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
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-medium text-foreground">
                {t("logoLabel")}
              </p>
              <p className="text-pretty text-xs leading-relaxed text-muted-foreground">
                {t("logoDialogHint")}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="basics-name">{t("nameLabel")}</Label>
              <Input
                id="basics-name"
                value={local.name}
                onChange={(e) =>
                  setLocal((s) => ({ ...s, name: e.target.value }))
                }
                placeholder={t("namePlaceholder")}
                required
              />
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
          </div>

          <div className="grid gap-2">
            <Label>{t("slugLabel")}</Label>
            <div
              className="flex min-w-0 items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2.5 text-sm"
              aria-readonly="true"
            >
              <Link2
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <span className="truncate text-muted-foreground">/business/</span>
              <span className="truncate font-medium text-foreground">{slug}</span>
            </div>
            <p className="text-xs text-muted-foreground">{t("slugReadonlyHint")}</p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="basics-description">{t("descriptionLabel")}</Label>
            <Textarea
              id="basics-description"
              value={local.description}
              onChange={(e) =>
                setLocal((s) => ({ ...s, description: e.target.value }))
              }
              maxLength={BUSINESS_DESCRIPTION_MAX_LENGTH}
              rows={4}
              className="min-h-[6.5rem]"
              placeholder={t("descriptionPlaceholder")}
            />
            <p className="text-right text-xs tabular-nums text-muted-foreground">
              {descriptionLength}/{BUSINESS_DESCRIPTION_MAX_LENGTH}
            </p>
          </div>

          <BasicsDialogSection title={t("connectGroupLabel")}>
            <div className="grid gap-3 sm:grid-cols-2">
              <BasicsPhoneField
                id="basics-phone"
                label={t("phoneLabel")}
                value={local.phone}
                onChange={(v) => setLocal((s) => ({ ...s, phone: v }))}
                placeholder={t("phonePlaceholder")}
              />
              <BasicsField
                id="basics-email"
                label={t("emailLabel")}
                value={local.email}
                onChange={(v) => setLocal((s) => ({ ...s, email: v }))}
                placeholder={t("emailPlaceholder")}
              />
              <BasicsField
                id="basics-instagram"
                label={t("instagramLabel")}
                value={local.instagram}
                onChange={(v) => setLocal((s) => ({ ...s, instagram: v }))}
                placeholder={t("instagramPlaceholder")}
              />
              <BasicsField
                id="basics-telegram"
                label={t("telegramLabel")}
                value={local.telegram}
                onChange={(v) => setLocal((s) => ({ ...s, telegram: v }))}
                placeholder={t("telegramPlaceholder")}
              />
            </div>
          </BasicsDialogSection>
        </div>
      </div>
      <DialogFooter
        className={cn(dashboardDialogFooterClass, dashboardDialogFooterActionsClass)}
      >
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={isBusy}
        >
          {t("cancel")}
        </Button>
        <Button type="submit" variant="gradient" disabled={isBusy}>
          {isSaving ? t("saving") : t("saveSection")}
        </Button>
      </DialogFooter>
    </form>
  );
}

function BasicsField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: Readonly<{
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}>) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

function BasicsPhoneField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: Readonly<{
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}>) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={value}
        onChange={(e) => onChange(formatBelarusPhoneInput(e.target.value))}
        placeholder={placeholder}
      />
    </div>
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
      <DialogContent
        className={cn("max-w-xl rounded-xl", popupDialogContentClass)}
      >
        <DashboardPageBasicsEditForm
          key={`${draft.name}\0${draft.category}\0${brandDraft.logo}\0${draft.phone}\0${draft.email}`}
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
