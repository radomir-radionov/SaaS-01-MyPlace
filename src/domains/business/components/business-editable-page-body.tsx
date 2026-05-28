"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";
import {
  BusinessProfileBanner,
  BusinessProfileCard,
} from "@/domains/business/components/business-profile-hero";
import { BusinessCatalogueSection } from "@/domains/business/components/business-catalogue-section";
import { listDefinedCatalogCategories } from "@/domains/business/components/business-catalogue-utils";
import { BusinessLocationExperienceSection } from "@/domains/business/components/business-location-experience-section";
import { resolveGalleryImages } from "@/domains/business/components/business-location-experience-utils";
import { useDashboardPageBusinessDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { useDashboardCatalogCategories } from "@/domains/business/hooks/use-dashboard-catalog-categories";
import { useDashboardPageCatalogEdit } from "@/domains/business/hooks/use-dashboard-page-catalog-edit";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { DashboardPageCatalogCategoryDialog } from "@/domains/business/components/dashboard-page-catalog-category-dialog";
import { DashboardPageBrandEditDialog } from "@/domains/business/components/dashboard-page-brand-edit-dialog";
import { DashboardPageContactEditDialog } from "@/domains/business/components/dashboard-page-contact-edit-dialog";
import { DashboardPageCatalogItemDialog } from "@/domains/business/components/dashboard-page-catalog-item-dialog";
import { DashboardPagePortfolioEditDialog } from "@/domains/business/components/dashboard-page-portfolio-edit-dialog";
import { DashboardPageBasicsEditDialog } from "@/domains/business/components/dashboard-page-basics-edit-dialog";
import { pageMainClassName } from "@/domains/business/components/business-public-page-layout";
import { useRouter } from "@/shared/i18n/navigation";

export type BusinessEditablePageBodyProps = Readonly<{
  business: BusinessPublic;
  slug: string;
  showChrome: boolean;
  services: Service[];
  productsList: Product[];
  formatCategory: (category: string) => string;
  isFollowing: boolean;
  showMessage: boolean;
  onFollow: () => void;
  onMessage: () => void;
  onShare: () => void;
  previewOnly?: boolean;
}>;

/** Dashboard page editor variant — loaded only when `editable` is true. */
export function BusinessEditablePageBody({
  business,
  slug,
  showChrome,
  services,
  productsList,
  formatCategory,
  isFollowing,
  showMessage,
  onFollow,
  onMessage,
  onShare,
  previewOnly = false,
}: BusinessEditablePageBodyProps) {
  const tEdit = useTranslations("dashboard.pages.workspace");
  const tLimits = useTranslations("dashboard.limits");
  const router = useRouter();
  const { subscription } = useDashboardWorkspace();
  const editLabel = tEdit("editLabel");
  const draft = useDashboardPageBusinessDraft(business, slug, previewOnly);
  const catalog = useDashboardPageCatalogEdit(business.id, previewOnly);
  const catalogCategories = useDashboardCatalogCategories(
    business,
    slug,
    services,
    productsList,
    previewOnly,
  );
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);
  const [basicsDialogOpen, setBasicsDialogOpen] = useState(false);
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const [portfolioDialogOpen, setPortfolioDialogOpen] = useState(false);
  const portfolioImages = resolveGalleryImages(
    business,
    slug,
    services,
    productsList,
  );

  function showCatalogLimitToast(kind: "service" | "product") {
    toast.error(kind === "service" ? tLimits("services") : tLimits("products"), {
      action: {
        label: tLimits("upgradeCta"),
        onClick: () => router.push("/pricing"),
      },
    });
  }

  function handleAddService(category?: string) {
    if (
      subscription &&
      services.length >= subscription.limits.maxServices
    ) {
      showCatalogLimitToast("service");
      return;
    }
    catalog.openCreate("service", { category });
  }

  function handleAddProduct(category?: string) {
    if (
      subscription &&
      productsList.length >= subscription.limits.maxProducts
    ) {
      showCatalogLimitToast("product");
      return;
    }
    catalog.openCreate("product", { category });
  }

  return (
    <>
      <div className={showChrome ? "pt-16" : undefined}>
        <BusinessProfileBanner
          banner={draft.displayBanner}
          editable
          onEditBrand={() => setBrandDialogOpen(true)}
          editLabel={editLabel}
        />
        <main className={pageMainClassName(true)}>
          <BusinessProfileCard
            business={business}
            slug={slug}
            onFollow={onFollow}
            isFollowing={isFollowing}
            showMessage={showMessage}
            onMessage={onMessage}
            onShare={onShare}
            editable
            basicsDraft={draft.basics}
            onEditBasics={() => setBasicsDialogOpen(true)}
            logoUrl={draft.displayLogo}
            onEditBrand={() => setBrandDialogOpen(true)}
            editLabel={editLabel}
          />
          <BusinessLocationExperienceSection
            business={business}
            slug={slug}
            services={services}
            products={productsList}
            editable
            onEditContact={() => setContactDialogOpen(true)}
            onEditPortfolio={() => setPortfolioDialogOpen(true)}
            editLabel={editLabel}
          />
          <BusinessCatalogueSection
            businessId={business.id}
            slug={slug}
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
            addServiceLabel={tEdit("addService")}
            addProductLabel={tEdit("addProduct")}
            editLabel={editLabel}
            catalogCategories={business.catalogCategories}
            onAddCategory={catalogCategories.openAddCategory}
            addCategoryLabel={tEdit("addCategory")}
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
        open={brandDialogOpen}
        onOpenChange={setBrandDialogOpen}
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
        draft={draft.basics}
        onDraftChange={draft.setBasics}
        onSave={draft.submitBasics}
        isSaving={draft.isSaving}
      />
      <DashboardPageContactEditDialog
        open={contactDialogOpen}
        onOpenChange={setContactDialogOpen}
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
        onSave={catalogCategories.addCategory}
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
          catalog.editingId != null
            ? () =>
                void catalog.handleDelete(catalog.editingId!, catalog.kind)
            : undefined
        }
        isPending={catalog.isPending}
      />
    </>
  );
}
