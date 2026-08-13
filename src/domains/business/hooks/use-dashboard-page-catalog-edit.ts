"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  DEFAULT_CATALOG_CURRENCY,
  normalizeCatalogCurrency,
  type CatalogCurrencyCode,
} from "@/domains/business/lib/catalog-currencies";
import { isCatalogItemOnSale } from "@/domains/business/lib/catalog-sale";
import type { Product, Service } from "@/domains/business/schemas";
import {
  useCreateProduct,
  useCreateService,
  useDeleteProduct,
  useDeleteService,
  useUpdateProduct,
  useUpdateService,
} from "@/domains/business/mutations";
import { ApiError } from "@/domains/business/queries/api-client";

export type CatalogKind = "service" | "product";

export type CatalogFormState = {
  name: string;
  description: string;
  price: string;
  compareAtPrice: string;
  onSale: boolean;
  currency: CatalogCurrencyCode;
  category: string;
  images: string[];
  /** Seller visibility intent: visible (active/pending/rejected) vs hidden. */
  visible: boolean;
  /** Last known moderation/lifecycle status from the server. */
  status: Service["status"] | Product["status"];
};

const emptyForm = (): CatalogFormState => ({
  name: "",
  description: "",
  price: "0",
  compareAtPrice: "",
  onSale: false,
  currency: DEFAULT_CATALOG_CURRENCY,
  category: "",
  images: [],
  visible: true,
  status: "pending",
});

export function useDashboardPageCatalogEdit(
  businessId: number,
  previewOnly = false,
) {
  const t = useTranslations("dashboard.pages.workspace");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [kind, setKind] = useState<CatalogKind>("service");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CatalogFormState>(emptyForm);

  const createService = useCreateService(businessId);
  const updateService = useUpdateService(businessId);
  const deleteService = useDeleteService(businessId);
  const createProduct = useCreateProduct(businessId);
  const updateProduct = useUpdateProduct(businessId);
  const deleteProduct = useDeleteProduct(businessId);

  const openCreate = useCallback(
    (catalogKind: CatalogKind, options?: { category?: string }) => {
      setKind(catalogKind);
      setEditingId(null);
      setForm({
        ...emptyForm(),
        category: options?.category?.trim() ?? "",
      });
      setDialogOpen(true);
    },
    [],
  );

  const openEdit = useCallback((catalogKind: CatalogKind, item: Service | Product) => {
    setKind(catalogKind);
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description,
      price: item.price,
      compareAtPrice: item.compareAtPrice ?? "",
      onSale: isCatalogItemOnSale(item.price, item.compareAtPrice),
      currency: normalizeCatalogCurrency(item.currency),
      category: item.category ?? "",
      images: item.images.length ? item.images : item.image ? [item.image] : [],
      visible: item.status !== "hidden",
      status: item.status,
    });
    setDialogOpen(true);
  }, []);

  const handleSave = useCallback(
    async (e: React.FormEvent, overrides?: Partial<CatalogFormState>) => {
      e.preventDefault();
      const data = { ...form, ...overrides };
      const price = data.price.trim();
      if (!data.name.trim() || !price) return;

      const compareAtPrice = data.onSale ? data.compareAtPrice.trim() : "";
      if (data.onSale && !isCatalogItemOnSale(price, compareAtPrice)) {
        toast.error(t("itemSalePriceInvalid"));
        return;
      }

      if (previewOnly) {
        toast.info(t("previewSaveNotice"));
        setDialogOpen(false);
        return;
      }

      const isService = kind === "service";
      const statusIntent = data.visible ? ("active" as const) : ("hidden" as const);

      try {
        if (isService) {
          const payload = {
            businessId,
            name: data.name.trim(),
            description: data.description.trim(),
            price,
            compareAtPrice: data.onSale ? compareAtPrice : null,
            currency: data.currency,
            category: data.category.trim() || null,
            image: data.images[0] ?? null,
            images: data.images,
            status: statusIntent,
          };
          if (editingId != null) {
            await updateService.mutateAsync({ id: editingId, ...payload });
          } else {
            await createService.mutateAsync(payload);
          }
        } else {
          const payload = {
            businessId,
            name: data.name.trim(),
            description: data.description.trim(),
            price,
            compareAtPrice: data.onSale ? compareAtPrice : null,
            currency: data.currency,
            category: data.category.trim() || null,
            image: data.images[0] ?? null,
            images: data.images,
            status: statusIntent,
          };
          if (editingId != null) {
            await updateProduct.mutateAsync({ id: editingId, ...payload });
          } else {
            await createProduct.mutateAsync(payload);
          }
        }
        setDialogOpen(false);
      } catch (err) {
        if (err instanceof ApiError && err.code === "CONTENT_BLOCKED") {
          toast.error(t("contentBlocked"));
          return;
        }
        if (
          err instanceof ApiError &&
          err.code === "CONTENT_MODERATION_UNAVAILABLE"
        ) {
          toast.error(t("contentModerationUnavailable"));
          return;
        }
        toast.error(t("saveError"));
      }
    },
    [
      businessId,
      createProduct,
      createService,
      editingId,
      form,
      kind,
      previewOnly,
      t,
      updateProduct,
      updateService,
    ],
  );

  const handleDelete = useCallback(
    async (id: number, catalogKind: CatalogKind): Promise<boolean> => {
      if (previewOnly) {
        toast.info(t("previewSaveNotice"));
        return false;
      }
      try {
        if (catalogKind === "service") {
          await deleteService.mutateAsync(id);
        } else {
          await deleteProduct.mutateAsync(id);
        }
        setDialogOpen(false);
        return true;
      } catch {
        toast.error(t("saveError"));
        return false;
      }
    },
    [deleteProduct, deleteService, previewOnly, t],
  );

  const isPending =
    createService.isPending ||
    updateService.isPending ||
    deleteService.isPending ||
    createProduct.isPending ||
    updateProduct.isPending ||
    deleteProduct.isPending;

  const dialogTitle =
    editingId == null
      ? kind === "service"
        ? t("newServiceTitle")
        : t("newProductTitle")
      : kind === "service"
        ? t("editServiceTitle")
        : t("editProductTitle");

  return {
    dialogOpen,
    setDialogOpen,
    kind,
    editingId,
    form,
    setForm,
    openCreate,
    openEdit,
    handleSave,
    handleDelete,
    isPending,
    dialogTitle,
  };
}
