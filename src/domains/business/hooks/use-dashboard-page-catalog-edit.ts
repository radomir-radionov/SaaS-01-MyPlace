"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useRouter } from "@/shared/i18n/navigation";

import { getOwnerLimitCodeFromError } from "@/domains/auth/owner-limit-error";
import {
  DEFAULT_CATALOG_CURRENCY,
  normalizeCatalogCurrency,
  type CatalogCurrencyCode,
} from "@/domains/business/lib/catalog-currencies";
import type { Product, Service } from "@/domains/business/schemas";
import {
  useCreateProduct,
  useCreateService,
  useDeleteProduct,
  useDeleteService,
  useUpdateProduct,
  useUpdateService,
} from "@/domains/business/mutations";

export type CatalogKind = "service" | "product";

export type CatalogFormState = {
  name: string;
  description: string;
  price: string;
  currency: CatalogCurrencyCode;
  category: string;
  images: string[];
  active: boolean;
};

const emptyForm = (): CatalogFormState => ({
  name: "",
  description: "",
  price: "",
  currency: DEFAULT_CATALOG_CURRENCY,
  category: "",
  images: [],
  active: true,
});

export function useDashboardPageCatalogEdit(
  businessId: number,
  previewOnly = false,
) {
  const t = useTranslations("dashboard.pages.workspace");
  const tLimits = useTranslations("dashboard.limits");
  const router = useRouter();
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
      currency: normalizeCatalogCurrency(item.currency),
      category: item.category ?? "",
      images: item.images.length ? item.images : item.image ? [item.image] : [],
      active: item.active,
    });
    setDialogOpen(true);
  }, []);

  const handleSave = useCallback(
    async (e: React.FormEvent, overrides?: Partial<CatalogFormState>) => {
      e.preventDefault();
      const data = { ...form, ...overrides };
      const price = data.price.trim();
      if (!data.name.trim() || !price) return;

      if (previewOnly) {
        toast.info(t("previewSaveNotice"));
        setDialogOpen(false);
        return;
      }

      const isService = kind === "service";

      try {
        if (isService) {
          const payload = {
            businessId,
            name: data.name.trim(),
            description: data.description.trim(),
            price,
            currency: data.currency,
            category: data.category.trim() || null,
            image: data.images[0] ?? null,
            images: data.images,
            active: data.active,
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
            currency: data.currency,
            category: data.category.trim() || null,
            image: data.images[0] ?? null,
            images: data.images,
            active: data.active,
          };
          if (editingId != null) {
            await updateProduct.mutateAsync({ id: editingId, ...payload });
          } else {
            await createProduct.mutateAsync(payload);
          }
        }
        toast.success(t("saveSuccess"));
        setDialogOpen(false);
      } catch (error) {
        const limitCode = getOwnerLimitCodeFromError(error);
        if (limitCode === "OWNER_LIMIT_SERVICES") {
          toast.error(tLimits("services"), {
            action: {
              label: tLimits("upgradeCta"),
              onClick: () => router.push("/pricing"),
            },
          });
          return;
        }
        if (limitCode === "OWNER_LIMIT_PRODUCTS") {
          toast.error(tLimits("products"), {
            action: {
              label: tLimits("upgradeCta"),
              onClick: () => router.push("/pricing"),
            },
          });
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
      router,
      t,
      tLimits,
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
        toast.success(t("saveSuccess"));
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
