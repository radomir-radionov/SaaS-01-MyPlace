"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MutableRefObject } from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { DashboardCatalogItemSecondaryImageGrid } from "@/domains/business/components/dashboard-catalog-item-secondary-image-grid";
import { DashboardDialogImageAttachField } from "@/domains/business/components/dashboard-dialog-image-attach-field";
import {
  dashboardDialogFormStackClass,
  dashboardDialogPriceInputClassName,
  dashboardDialogHeaderClass,
  dashboardDialogBodyScrollClass,
  dashboardDialogFormStackBottomClass,
  dashboardDialogFooterActionsClass,
  dashboardDialogFooterClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import { stripPriceFormatting } from "@/domains/business/components/business-catalogue-utils";
import {
  CATALOG_CURRENCY_CODES,
  type CatalogCurrencyCode,
} from "@/domains/business/lib/catalog-currencies";
import type { CatalogFormState, CatalogKind } from "@/domains/business/hooks/use-dashboard-page-catalog-edit";
import { useUploadPortfolioImage } from "@/domains/business/mutations/use-upload-portfolio-image";
import { portfolioImageFileError } from "@/domains/business/portfolio-image-constants";
import { ApiError } from "@/domains/business/queries/api-client";
import { CATALOG_ITEM_DESCRIPTION_MAX_LENGTH } from "@/domains/business/schemas";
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
import { CATALOG_MARKETPLACE_CARD_MAX_WIDTH_PX } from "@/domains/business/components/business-catalogue-grid";
import { cn } from "@/shared/lib/utils";

const dialogToggleSelectedClass =
  "brand-cta-gradient";

function normalizeCatalogImages(images: readonly string[]) {
  return images
    .map((value) => value.trim())
    .filter(Boolean)
    .filter((value, imageIndex, list) => list.indexOf(value) === imageIndex)
    .slice(0, 6);
}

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
  onSubmit: (e: React.FormEvent, overrides?: Partial<CatalogFormState>) => void;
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
  const tBusiness = useTranslations("business");
  const uploadImage = useUploadPortfolioImage(businessId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageUploadTargetIndexRef = useRef(0);
  const priceCommitRef = useRef<(() => string) | null>(null);
  const compareAtCommitRef = useRef<(() => string) | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const normalizedImages = useMemo(
    () => normalizeCatalogImages(form.images),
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
    imageUploadTargetIndexRef.current = index;
    fileInputRef.current?.click();
  }

  function setCatalogImageAt(index: number, nextUrl: string) {
    const trimmed = nextUrl.trim();
    if (!trimmed) return;
    const safeIndex = Math.max(0, Math.min(index, 5));
    setForm((f) => {
      const current = normalizeCatalogImages(f.images).filter((image) => image !== trimmed);
      const base = [...current];
      if (safeIndex >= base.length) {
        base.push(trimmed);
      } else {
        base[safeIndex] = trimmed;
      }
      return { ...f, images: base.slice(0, 6) };
    });
  }

  function removeCatalogImageAt(index: number) {
    setForm((f) => {
      const base = normalizeCatalogImages(f.images);
      if (index < 0 || index >= base.length) return f;
      base.splice(index, 1);
      return { ...f, images: base };
    });
  }

  function reorderSecondaryImages(fromUrl: string, toUrl: string) {
    setForm((f) => {
      const images = normalizeCatalogImages(f.images);
      const primary = images[0];
      const secondaries = [...images.slice(1)];
      const fromIndex = secondaries.indexOf(fromUrl);
      const toIndex = secondaries.indexOf(toUrl);
      if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return f;
      const [moved] = secondaries.splice(fromIndex, 1);
      if (!moved) return f;
      secondaries.splice(toIndex, 0, moved);
      return { ...f, images: primary ? [primary, ...secondaries] : secondaries };
    });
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
      setCatalogImageAt(imageUploadTargetIndexRef.current, publicUrl);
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
      setIsUploadingImage(false);
    }
  }

  const imageBusy = isUploadingImage || uploadImage.isPending;
  const formBusy = isPending || imageBusy;

  function handleFormSubmit(e: React.FormEvent) {
    const price = priceCommitRef.current?.() ?? form.price;
    const compareAtPrice = compareAtCommitRef.current?.() ?? form.compareAtPrice;
    onSubmit(e, { price, compareAtPrice });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-w-3xl rounded-xl", popupDialogContentClass)}>
        <form
          className="flex max-h-[90vh] min-h-0 flex-col overflow-hidden"
          onSubmit={handleFormSubmit}
        >
          <DialogHeader className={dashboardDialogHeaderClass}>
            <DialogTitleRow>
              <DialogTitle>{dialogTitle}</DialogTitle>
            </DialogTitleRow>
          </DialogHeader>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={formBusy}
            onChange={(e) => void handleImageFileChange(e)}
          />
          <div className={dashboardDialogBodyScrollClass}>
            <div className={cn(dashboardDialogFormStackClass, dashboardDialogFormStackBottomClass)}>
            <div
              className="grid min-w-0 gap-5 sm:grid-cols-[minmax(0,var(--catalog-item-dialog-media-width))_minmax(0,1fr)] sm:items-start"
              style={
                {
                  "--catalog-item-dialog-media-width": `${CATALOG_MARKETPLACE_CARD_MAX_WIDTH_PX}px`,
                } as CSSProperties
              }
            >
              <div
                className="mx-auto flex w-full min-w-0 shrink-0 flex-col gap-2.5 sm:mx-0"
                style={{ maxWidth: CATALOG_MARKETPLACE_CARD_MAX_WIDTH_PX }}
              >
                <DashboardDialogImageAttachField
                  variant="item"
                  itemDensity="default"
                  label={t("itemImage")}
                  labelId="catalog-item-image-label"
                  imageUrl={normalizedImages[0] ?? ""}
                  disabled={formBusy}
                  isUploading={isUploadingImage}
                  onAttach={() => openImagePicker(0)}
                  onRemove={
                    normalizedImages[0]
                      ? () => removeCatalogImageAt(0)
                      : undefined
                  }
                  changeLabel={t("itemImageChange")}
                  removeLabel={t("itemImageRemove")}
                  showLabel={false}
                />
                <div className="grid gap-2">
                  <Label className="text-muted-foreground">
                    {t("itemImage")} (2–6)
                  </Label>
                  <DashboardCatalogItemSecondaryImageGrid
                    normalizedImages={normalizedImages}
                    kind={kind}
                    disabled={formBusy}
                    compactSlots
                    sortable={!previewOnly}
                    attachLabel={(index) =>
                      normalizedImages[index]
                        ? t("itemImageChange")
                        : t("imageAttachEmptyHint")
                    }
                    removeLabel={() => t("itemImageRemove")}
                    dragHandleLabel={tBusiness("catalogue.dragHandle")}
                    onAttach={openImagePicker}
                    onRemove={removeCatalogImageAt}
                    onReorderSecondaries={reorderSecondaryImages}
                  />
                </div>
              </div>
              <div className={cn(dashboardDialogFormStackClass, "min-w-0 gap-3")}>
            <Field
              label={t("itemName")}
              placeholder={t("itemNamePlaceholder")}
              value={form.name}
              onChange={(v) => setForm((f) => ({ ...f, name: v }))}
              required
            />
            <div className="grid min-w-0 gap-2">
              <Label>{t("itemDescription")}</Label>
              <Textarea
                className="min-w-0"
                value={form.description}
                placeholder={t("itemDescriptionPlaceholder")}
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
              placeholder={t("itemPricePlaceholder")}
              value={form.price}
              currency={form.currency}
              commitRef={priceCommitRef}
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
            <div className="grid gap-2">
              <Label>{t("itemOnSale")}</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={cn(form.onSale && dialogToggleSelectedClass)}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      onSale: true,
                      compareAtPrice: f.compareAtPrice.trim() || f.price,
                    }))
                  }
                >
                  {t("itemOnSaleYes")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={cn(!form.onSale && dialogToggleSelectedClass)}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      onSale: false,
                      compareAtPrice: "",
                    }))
                  }
                >
                  {t("itemOnSaleNo")}
                </Button>
              </div>
            </div>
            {form.onSale ? (
              <PriceField
                label={t("itemCompareAtPrice")}
                currencyLabel={t("itemCurrency")}
                placeholder={t("itemCompareAtPricePlaceholder")}
                value={form.compareAtPrice}
                currency={form.currency}
                commitRef={compareAtCommitRef}
                onChange={(v) => setForm((f) => ({ ...f, compareAtPrice: v }))}
                onCurrencyChange={(currency) =>
                  setForm((f) => ({ ...f, currency }))
                }
                currencyOptions={CATALOG_CURRENCY_CODES.map((code) => ({
                  value: code,
                  label: t(`currencies.${code}`),
                }))}
                hideCurrency
                required
              />
            ) : null}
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
                placeholder={t("categoryNamePlaceholder")}
                value={form.category}
                onChange={(v) => setForm((f) => ({ ...f, category: v }))}
              />
            )}
            <div className="grid gap-2">
              <Label>{t("itemActive")}</Label>
              {form.status === "pending" ? (
                <p className="text-sm text-muted-foreground">{t("itemStatusPending")}</p>
              ) : null}
              {form.status === "rejected" ? (
                <p className="text-sm text-destructive">{t("itemStatusRejected")}</p>
              ) : null}
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={cn(form.visible && dialogToggleSelectedClass)}
                  onClick={() => setForm((f) => ({ ...f, visible: true }))}
                >
                  {t("itemActiveYes")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={cn(!form.visible && dialogToggleSelectedClass)}
                  onClick={() => setForm((f) => ({ ...f, visible: false }))}
                >
                  {t("itemActiveNo")}
                </Button>
              </div>
              </div>
              </div>
            </div>
            </div>
          </div>
          <DialogFooter
            className={cn(
              dashboardDialogFooterClass,
              "min-w-0 flex-row flex-wrap sm:justify-between",
            )}
          >
            {editingId != null && onDelete ? (
              <Button
                type="button"
                variant="outline"
                onClick={onDelete}
                disabled={formBusy}
              >
                <Trash2 className="size-4" aria-hidden />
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
                variant="gradient"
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
  placeholder,
  required,
  type = "text",
}: Readonly<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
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
        placeholder={placeholder}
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
  placeholder,
  commitRef,
  onChange,
  onCurrencyChange,
  currencyOptions,
  required,
  hideCurrency = false,
}: Readonly<{
  label: string;
  currencyLabel: string;
  value: string;
  currency: CatalogCurrencyCode;
  placeholder?: string;
  commitRef?: MutableRefObject<(() => string) | null>;
  onChange: (value: string) => void;
  onCurrencyChange: (currency: CatalogCurrencyCode) => void;
  currencyOptions: ReadonlyArray<{ value: CatalogCurrencyCode; label: string }>;
  required?: boolean;
  hideCurrency?: boolean;
}>) {
  const [draft, setDraft] = useState(() => stripPriceFormatting(value));
  const lastSyncedValueRef = useRef(value);

  useEffect(() => {
    if (value !== lastSyncedValueRef.current) {
      lastSyncedValueRef.current = value;
      setDraft(stripPriceFormatting(value));
    }
  }, [value]);

  const commitDraft = useCallback(() => {
    const next = stripPriceFormatting(draft);
    setDraft(next);
    if (next !== stripPriceFormatting(lastSyncedValueRef.current)) {
      lastSyncedValueRef.current = next;
      onChange(next);
    }
    return next;
  }, [draft, onChange]);

  useEffect(() => {
    if (!commitRef) return;
    commitRef.current = commitDraft;
    return () => {
      commitRef.current = null;
    };
  }, [commitDraft, commitRef]);

  return (
    <div className="grid min-w-0 gap-2">
      <Label>{label}</Label>
      <div
        className={cn(
          "grid min-w-0 gap-2",
          !hideCurrency && "sm:grid-cols-[minmax(0,1fr)_9.5rem]",
        )}
      >
        <div className="relative min-w-0">
          <Input
            className={cn(dashboardDialogPriceInputClassName, "min-w-0 text-neutral-900")}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={draft}
            placeholder={placeholder}
            onChange={(e) => setDraft(stripPriceFormatting(e.target.value))}
            onBlur={commitDraft}
            required={required}
            aria-label={label}
          />
        </div>
        {!hideCurrency ? (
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
        ) : null}
      </div>
    </div>
  );
}
