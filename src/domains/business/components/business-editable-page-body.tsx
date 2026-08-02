"use client";

import { useCallback, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";
import {
  BusinessProfileBanner,
  BusinessProfileCard,
} from "@/domains/business/components/business-profile-hero";
import { BusinessCatalogueSection } from "@/domains/business/components/business-catalogue-section";
import {
  buildCatalogueItems,
  filterCatalogueByCategory,
  filterCatalogueByTab,
  listDefinedCatalogCategories,
} from "@/domains/business/components/business-catalogue-utils";
import { BusinessLocationExperienceSection } from "@/domains/business/components/business-location-experience-section";
import { resolveGalleryImages } from "@/domains/business/components/business-location-experience-utils";
import { useDashboardPageBusinessDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { useDashboardCatalogCategories } from "@/domains/business/hooks/use-dashboard-catalog-categories";
import { useDashboardPageCatalogEdit } from "@/domains/business/hooks/use-dashboard-page-catalog-edit";
import { DashboardPageCatalogCategoryDialog } from "@/domains/business/components/dashboard-page-catalog-category-dialog";
import { DashboardPageBrandEditDialog } from "@/domains/business/components/dashboard-page-brand-edit-dialog";
import { DashboardPageContactEditDialog } from "@/domains/business/components/dashboard-page-contact-edit-dialog";
import { DashboardPageCatalogItemDialog } from "@/domains/business/components/dashboard-page-catalog-item-dialog";
import { DashboardDeleteCatalogItemDialog } from "@/domains/business/components/dashboard-delete-catalog-item-dialog";
import { DashboardPagePortfolioEditDialog } from "@/domains/business/components/dashboard-page-portfolio-edit-dialog";
import { DashboardPageBasicsEditDialog } from "@/domains/business/components/dashboard-page-basics-edit-dialog";
import {
  readVisitDialogOpen,
  writeVisitDialogOpen,
} from "@/domains/business/lib/visit-dialog-session";
import { pageMainClassName } from "@/domains/business/components/business-public-page-layout";

export type BusinessEditablePageBodyProps = Readonly<{
  business: BusinessPublic;
  slug: string;
  showChrome: boolean;
  services: Service[];
  productsList: Product[];
  formatCategory: (category: string) => string;
  onShare: () => void;
  previewOnly?: boolean;
  /** When set, shown on the profile card instead of the default Share control. */
  workspaceActions?: ReactNode;
}>;

/** Dashboard page editor variant — loaded only when `editable` is true. */
export function BusinessEditablePageBody({
  business,
  slug,
  showChrome,
  services,
  productsList,
  formatCategory,
  onShare,
  previewOnly = false,
  workspaceActions,
}: BusinessEditablePageBodyProps) {
  const tEdit = useTranslations("dashboard.pages.workspace");
  const editLabel = tEdit("editLabel");
  const { data: user } = useCurrentUser();
  const draft = useDashboardPageBusinessDraft(
    business,
    slug,
    previewOnly,
    user?.email,
  );
  const catalog = useDashboardPageCatalogEdit(business.id, previewOnly);
  const catalogCategories = useDashboardCatalogCategories(
    business,
    slug,
    services,
    productsList,
    previewOnly,
  );
  const [bannerDialogOpen, setBannerDialogOpen] = useState(false);
  const [basicsDialogOpen, setBasicsDialogOpen] = useState(false);
  const [contactDialogOpen, setContactDialogOpenState] = useState(() =>
    readVisitDialogOpen(business.id),
  );
  const setContactDialogOpen = useCallback(
    (open: boolean) => {
      writeVisitDialogOpen(business.id, open);
      setContactDialogOpenState(open);
    },
    [business.id],
  );
  const [portfolioDialogOpen, setPortfolioDialogOpen] = useState(false);
  const [deleteEditItemOpen, setDeleteEditItemOpen] = useState(false);
  const [isDeletingEditItem, setIsDeletingEditItem] = useState(false);
  const portfolioImages = resolveGalleryImages(business, slug);

  async function confirmDeleteEditItem() {
    if (catalog.editingId == null || isDeletingEditItem) return;
    setIsDeletingEditItem(true);
    try {
      await catalog.handleDelete(catalog.editingId, catalog.kind);
      setDeleteEditItemOpen(false);
    } finally {
      setIsDeletingEditItem(false);
    }
  }

  function handleAddService(category?: string) {
    catalog.openCreate("service", { category });
  }

  function handleAddProduct(category?: string) {
    catalog.openCreate("product", { category });
  }

  return (
    <>
      <div className={showChrome ? "pt-16" : undefined}>
        <BusinessProfileBanner
          banner={draft.displayBanner}
          editable
          onEditBanner={() => setBannerDialogOpen(true)}
          editLabel={editLabel}
        />
        <main className={pageMainClassName(true)}>
          <BusinessProfileCard
            business={business}
            slug={slug}
            onShare={onShare}
            showShare={workspaceActions == null}
            extraActions={workspaceActions}
            editable
            basicsDraft={draft.basics}
            visitDraft={draft.contact}
            onEditBasics={() => setBasicsDialogOpen(true)}
            logoUrl={draft.displayLogo}
            editLabel={editLabel}
          />
          <BusinessLocationExperienceSection
            business={business}
            slug={slug}
            editable
            visitDraft={draft.contact}
            onEditContact={() => setContactDialogOpen(true)}
            onEditPortfolio={() => setPortfolioDialogOpen(true)}
            editLabel={editLabel}
          />
          <BusinessCatalogueSection
            businessId={business.id}
            slug={slug}
            business={business}
            services={services}
            products={productsList}
            formatCategory={formatCategory}
            editable
            onAddService={handleAddService}
            onAddProduct={handleAddProduct}
            onEditItem={(entry) =>
              catalog.openEdit(
                entry.kind === "service" ? "service" : "product",
                entry.item,
              )
            }
            onDeleteItem={(entry) =>
              catalog.handleDelete(
                entry.item.id,
                entry.kind === "service" ? "service" : "product",
              )
            }
            addServiceLabel={tEdit("addService")}
            addProductLabel={tEdit("addProduct")}
            editLabel={editLabel}
            deleteItemLabel={tEdit("deleteItem")}
            catalogCategories={business.catalogCategories}
            onManageCategories={catalogCategories.openManageCategories}
            manageCategoriesLabel={tEdit("editCategories")}
            addCategoryLabel={tEdit("addCategory")}
            noCategoriesMessage={tEdit("editCategoriesEmpty")}
            addItemNeedsCategoryHint={tEdit("addItemNeedsCategory")}
            preferredCategory={catalogCategories.preferredCategory}
            onPreferredCategoryApplied={catalogCategories.clearPreferredCategory}
            previewOnly={previewOnly}
            activeCatalogEdit={
              catalog.dialogOpen && catalog.editingId != null
                ? { kind: catalog.kind, id: catalog.editingId }
                : null
            }
          />
        </main>
      </div>

      <DashboardPageBrandEditDialog
        open={bannerDialogOpen}
        onOpenChange={setBannerDialogOpen}
        field="banner"
        businessId={business.id}
        previewOnly={previewOnly}
        draft={draft.brand}
        onDraftChange={draft.setBrand}
        onSave={draft.submitBrand}
        isSaving={draft.isSaving}
      />
      <DashboardPageBasicsEditDialog
        open={basicsDialogOpen}
        onOpenChange={setBasicsDialogOpen}
        slug={slug}
        businessId={business.id}
        previewOnly={previewOnly}
        draft={draft.basics}
        brandDraft={draft.brand}
        onDraftChange={draft.setBasics}
        onSave={draft.submitBasicsAndLogo}
        isSaving={draft.isSaving}
      />
      <DashboardPageContactEditDialog
        open={contactDialogOpen}
        onOpenChange={setContactDialogOpen}
        businessId={business.id}
        draft={draft.contact}
        onDraftChange={draft.setContact}
        onSave={draft.submitContact}
        isSaving={draft.isSaving}
      />
      <DashboardPagePortfolioEditDialog
        open={portfolioDialogOpen}
        onOpenChange={setPortfolioDialogOpen}
        business={business}
        slug={slug}
        initialImages={portfolioImages}
        previewOnly={previewOnly}
      />
      <DashboardPageCatalogCategoryDialog
        open={catalogCategories.dialogOpen}
        onOpenChange={catalogCategories.setDialogOpen}
        tab={catalogCategories.pendingTab}
        categories={catalogCategories.getManageCategories(catalogCategories.pendingTab)}
        formatCategory={formatCategory}
        onSave={catalogCategories.saveCategoryChanges}
        onRemoveCategory={(category) => {
          const tab = catalogCategories.pendingTab;
          const tabItems = filterCatalogueByTab(
            buildCatalogueItems(services, productsList),
            tab,
          );
          const itemsInCategory = filterCatalogueByCategory(tabItems, category);
          return catalogCategories.removeCategory(
            category,
            formatCategory(category),
            itemsInCategory.map((entry) => ({
              id: entry.item.id,
              kind: entry.kind === "service" ? "service" : "product",
            })),
            tab,
          );
        }}
        isSaving={catalogCategories.isSaving}
      />
      <DashboardPageCatalogItemDialog
        open={catalog.dialogOpen}
        onOpenChange={catalog.setDialogOpen}
        businessId={business.id}
        previewOnly={previewOnly}
        kind={catalog.kind}
        editingId={catalog.editingId}
        form={catalog.form}
        setForm={catalog.setForm}
        categoryOptions={listDefinedCatalogCategories(
          business.catalogCategories,
          catalog.kind === "service" ? "services" : "shop",
        )}
        dialogTitle={catalog.dialogTitle}
        onSubmit={catalog.handleSave}
        onDelete={
          catalog.editingId != null ? () => setDeleteEditItemOpen(true) : undefined
        }
        isPending={catalog.isPending}
      />
      <DashboardDeleteCatalogItemDialog
        open={deleteEditItemOpen}
        itemName={catalog.form.name.trim() || null}
        isDeleting={isDeletingEditItem || catalog.isPending}
        onOpenChange={(open) => {
          if (!open && !isDeletingEditItem) {
            setDeleteEditItemOpen(false);
          }
        }}
        onConfirm={() => void confirmDeleteEditItem()}
      />
    </>
  );
}
