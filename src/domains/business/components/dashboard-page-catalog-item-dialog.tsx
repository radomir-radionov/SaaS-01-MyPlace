"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { X } from "lucide-react";

import { DashboardDialogImageAttachField } from "@/domains/business/components/dashboard-dialog-image-attach-field";
import { dashboardDialogPrimaryButtonClass } from "@/domains/business/components/dashboard-dialog-styles";
import {
  catalogPriceCompactClassName,
  getCatalogueCurrencySymbol,
  stripPriceFormatting,
} from "@/domains/business/components/business-catalogue-utils";
import {
  CATALOG_CURRENCY_CODES,
  type CatalogCurrencyCode,
} from "@/domains/business/lib/catalog-currencies";
import type { CatalogFormState, CatalogKind } from "@/domains/business/hooks/use-dashboard-page-catalog-edit";
import { useUploadPortfolioImage } from "@/domains/business/mutations/use-upload-portfolio-image";
import { portfolioImageFileError } from "@/domains/business/portfolio-image-constants";
import { CATALOG_ITEM_DESCRIPTION_MAX_LENGTH } from "@/domains/business/schemas";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Textarea } from "@/shared/components/ui/textarea";
import { cn } from "@/shared/lib/utils";

const dialogToggleSelectedClass =
  "border-neutral-900 bg-neutral-900 text-white shadow-sm hover:bg-neutral-900 hover:text-white";
type DashboardPageCatalogItemDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessId: number;
  previewOnly?: boolean;
  kind: CatalogKind;
  editingId: number | null;
  form: CatalogFormState;
  setForm: React.Dispatch<React.SetStateAction<CatalogFormState>>;
  dialogTitle: string;
  onSubmit: (e: React.FormEvent) => void;
  onDelete?: () => void;
  isPending: boolean;
  /** When set, category is chosen from this list only (seller catalogue categories). */
  categoryOptions?: readonly string[];
}>;

export function DashboardPageCatalogItemDialog({
  open,
  onOpenChange,
  businessId,
  previewOnly = false,
  kind,
  editingId,
  form,
  setForm,
  dialogTitle,
  onSubmit,
  onDelete,
  isPending,
  categoryOptions = [],
}: DashboardPageCatalogItemDialogProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const uploadImage = useUploadPortfolioImage(businessId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageUploadTargetIndex, setImageUploadTargetIndex] = useState(0);

  const normalizedImages = useMemo(
    () =>
      form.images
        .map((value) => value.trim())
        .filter(Boolean)
        .filter((value, index, list) => list.indexOf(value) === index)
        .slice(0, 6),
    [form.images],
  );

  const resolvedCategoryOptions = useMemo(() => {
    const names = categoryOptions.map((name) => name.trim()).filter(Boolean);
    const current = form.category.trim();
    if (
      editingId != null &&
      current &&
      !names.some((name) => name.toLowerCase() === current.toLowerCase())
    ) {
      return [...names, current].sort((a, b) => a.localeCompare(b));
    }
    return names;
  }, [categoryOptions, editingId, form.category]);

  useEffect(() => {
    if (!open || editingId != null || resolvedCategoryOptions.length === 0) return;
    if (form.category.trim()) return;
    setForm((f) => ({ ...f, category: resolvedCategoryOptions[0] }));
  }, [editingId, form.category, open, resolvedCategoryOptions, setForm]);

  function openImagePicker(index: number) {
    if (previewOnly) {
      toast.info(t("previewSaveNotice"));
      return;
    }
    setImageUploadTargetIndex(index);
    fileInputRef.current?.click();
  }

  function setCatalogImageAt(index: number, nextUrl: string) {
    const trimmed = nextUrl.trim();
    if (!trimmed) return;
    const current = normalizedImages.filter((image) => image !== trimmed);
    const base = current.slice(0, 6);
    const safeIndex = Math.max(0, Math.min(index, 5));
    if (safeIndex >= base.length) {
      base.push(trimmed);
    } else {
      base[safeIndex] = trimmed;
    }
    setForm((f) => ({ ...f, images: base.slice(0, 6) }));
  }

  function removeCatalogImageAt(index: number) {
    const base = [...normalizedImages];
    if (index < 0 || index >= base.length) return;
    base.splice(index, 1);
    setForm((f) => ({ ...f, images: base }));
  }

  async function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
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

    setIsUploadingImage(true);
    try {
      const publicUrl = await uploadImage.mutateAsync(file);
      setCatalogImageAt(imageUploadTargetIndex, publicUrl);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("portfolioImageUploadError"));
    } finally {
      setIsUploadingImage(false);
    }
  }

  const imageBusy = isUploadingImage || uploadImage.isPending;
  const formBusy = isPending || imageBusy;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-x-hidden overflow-y-auto">
        <form className="min-w-0" onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
          </DialogHeader>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={formBusy}
            onChange={(e) => void handleImageFileChange(e)}
          />
          <div className="grid min-w-0 gap-3 py-4 pb-6">
            <DashboardDialogImageAttachField
              variant="item"
              label={t("itemImage")}
              labelId="catalog-item-image-label"
              imageUrl={normalizedImages[0] ?? ""}
              disabled={formBusy}
              isUploading={isUploadingImage}
              onAttach={() => openImagePicker(0)}
            />
            <div className="grid gap-2">
              <Label>{t("itemImage")} (2-6)</Label>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((index) => {
                  const imageUrl = normalizedImages[index] ?? "";
                  const hasImage = imageUrl.length > 0;
                  const canAttach = hasImage || index <= normalizedImages.length;
                  return (
                    <div key={index} className="relative">
                      <button
                        type="button"
                        className={cn(
                          "relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-md border bg-muted transition-colors",
                          hasImage
                            ? "cursor-pointer hover:bg-muted/80"
                            : canAttach
                              ? "cursor-pointer border-dashed hover:bg-muted/80"
                              : "cursor-not-allowed opacity-50",
                        )}
                        disabled={formBusy || !canAttach}
                        onClick={() => openImagePicker(index)}
                        aria-label={`Attach image ${index + 1}`}
                      >
                        {hasImage ? (
                          <CatalogImage
                            src={imageUrl}
                            alt=""
                            fill
                            sizes="120px"
                            className="object-cover"
                          />
                        ) : (
                          <CatalogMediaPlaceholder
                            variant={kind === "service" ? "service" : "product"}
                          />
                        )}
                      </button>
                      {hasImage ? (
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="absolute -right-2 -top-2 z-10 h-6 w-6 rounded-full border-border bg-background shadow-sm"
                          onClick={() => removeCatalogImageAt(index)}
                          disabled={formBusy}
                          aria-label={`Remove image ${index + 1}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
            <Field
              label={t("itemName")}
              value={form.name}
              onChange={(v) => setForm((f) => ({ ...f, name: v }))}
              required
            />
            <div className="grid min-w-0 gap-2">
              <Label>{t("itemDescription")}</Label>
              <Textarea
                className="min-w-0"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                maxLength={CATALOG_ITEM_DESCRIPTION_MAX_LENGTH}
                rows={3}
              />
            </div>
            <PriceField
              label={t("itemPrice")}
              currencyLabel={t("itemCurrency")}
              value={form.price}
              currency={form.currency}
              onChange={(v) => setForm((f) => ({ ...f, price: v }))}
              onCurrencyChange={(currency) =>
                setForm((f) => ({ ...f, currency }))
              }
              currencyOptions={CATALOG_CURRENCY_CODES.map((code) => ({
                value: code,
                label: t(`currencies.${code}`),
              }))}
              required
            />
            {resolvedCategoryOptions.length > 0 ? (
              <div className="grid gap-2">
                <Label>{t("itemCategory")}</Label>
                <Select
                  value={
                    resolvedCategoryOptions.includes(form.category)
                      ? form.category
                      : resolvedCategoryOptions[0]
                  }
                  onValueChange={(value) =>
                    setForm((f) => ({ ...f, category: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("categoryPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {resolvedCategoryOptions.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <Field
                label={t("itemCategory")}
                value={form.category}
                onChange={(v) => setForm((f) => ({ ...f, category: v }))}
              />
            )}
            <div className="grid gap-2">
              <Label>{t("itemActive")}</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={cn(form.active && dialogToggleSelectedClass)}
                  onClick={() => setForm((f) => ({ ...f, active: true }))}
                >
                  {t("itemActiveYes")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={cn(!form.active && dialogToggleSelectedClass)}
                  onClick={() => setForm((f) => ({ ...f, active: false }))}
                >
                  {t("itemActiveNo")}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter className="min-w-0 flex-wrap gap-2 sm:justify-between">
            {editingId != null && onDelete ? (
              <Button
                type="button"
                variant="outline"
                className="border-border text-foreground hover:bg-muted/60"
                onClick={onDelete}
                disabled={formBusy}
              >
                {t("deleteItem")}
              </Button>
            ) : (
              <span className="hidden sm:block sm:flex-1" aria-hidden />
            )}
            <div className="flex min-w-0 flex-wrap gap-2 sm:ml-auto sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={formBusy}
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                variant="outline"
                className={dashboardDialogPrimaryButtonClass}
                disabled={formBusy}
              >
                {editingId == null ? t("createItem") : t("updateItem")}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
  type = "text",
}: Readonly<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
}>) {
  return (
    <div className="grid min-w-0 gap-2">
      <Label>{label}</Label>
      <Input
        className="min-w-0"
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      />
    </div>
  );
}

function PriceField({
  label,
  currencyLabel,
  value,
  currency,
  onChange,
  onCurrencyChange,
  currencyOptions,
  required,
}: Readonly<{
  label: string;
  currencyLabel: string;
  value: string;
  currency: CatalogCurrencyCode;
  onChange: (value: string) => void;
  onCurrencyChange: (currency: CatalogCurrencyCode) => void;
  currencyOptions: ReadonlyArray<{ value: CatalogCurrencyCode; label: string }>;
  required?: boolean;
}>) {
  const locale = useLocale();
  const currencySymbol = getCatalogueCurrencySymbol(locale, currency);
  const inputValue = stripPriceFormatting(value);

  return (
    <div className="grid min-w-0 gap-2">
      <Label>{label}</Label>
      <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_9.5rem]">
        <div className="relative min-w-0">
          <span
            className={cn(
              catalogPriceCompactClassName,
              "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2",
            )}
            aria-hidden
          >
            {currencySymbol}
          </span>
          <Input
            className={cn(catalogPriceCompactClassName, "min-w-0 pl-7")}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={inputValue}
            onChange={(e) => onChange(stripPriceFormatting(e.target.value))}
            required={required}
            aria-label={label}
          />
        </div>
        <div className="grid min-w-0 gap-2">
          <Label className="sr-only">{currencyLabel}</Label>
          <Select
            value={currency}
            onValueChange={(next) =>
              onCurrencyChange(next as CatalogCurrencyCode)
            }
          >
            <SelectTrigger aria-label={currencyLabel}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {currencyOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
