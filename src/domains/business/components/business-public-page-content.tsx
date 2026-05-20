"use client";

import type { ReactNode } from "react";
import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useBusinessFollows } from "@/domains/business/hooks/use-business-follows";
import { useClientCart } from "@/domains/business/hooks/use-client-cart";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { Button } from "@/shared/components/ui/button";
import {
  useBusinessBySlug,
  useServicesByBusinessId,
  useProductsByBusinessId,
} from "@/domains/business/queries";
import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";
import { UNCATEGORIZED } from "@/domains/business/components/business-catalogue-utils";
import { BusinessPublicChrome } from "@/domains/business/components/business-public-chrome";
import { BusinessPublicHeaderAccount } from "@/domains/business/components/business-public-header-account";
import {
  BusinessProfileBanner,
  BusinessProfileCard,
} from "@/domains/business/components/business-profile-hero";
import { BusinessCatalogueSection } from "@/domains/business/components/business-catalogue-section";
import { BusinessLocationExperienceSection } from "@/domains/business/components/business-location-experience-section";
import { resolveGalleryImages } from "@/domains/business/components/business-location-experience-utils";
import { BusinessSelectionBar } from "@/domains/business/components/business-selection-bar";
import { useDashboardPageBusinessDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { useDashboardCatalogCategories } from "@/domains/business/hooks/use-dashboard-catalog-categories";
import { useDashboardPageCatalogEdit } from "@/domains/business/hooks/use-dashboard-page-catalog-edit";
import { DashboardPageCatalogCategoryDialog } from "@/domains/business/components/dashboard-page-catalog-category-dialog";
import { DashboardPageBrandEditDialog } from "@/domains/business/components/dashboard-page-brand-edit-dialog";
import { DashboardPageContactEditDialog } from "@/domains/business/components/dashboard-page-contact-edit-dialog";
import { DashboardPageCatalogItemDialog } from "@/domains/business/components/dashboard-page-catalog-item-dialog";
import { DashboardPagePortfolioEditDialog } from "@/domains/business/components/dashboard-page-portfolio-edit-dialog";
import { DashboardPageBasicsEditDialog } from "@/domains/business/components/dashboard-page-basics-edit-dialog";

export type BusinessPublicPageContentProps = Readonly<{
  slug: string;
  embedded?: boolean;
  editable?: boolean;
  /** Editor UI without persisting changes (shared demo preview). */
  previewOnly?: boolean;
}>;

function pageMainClassName(embedded: boolean) {
  return embedded
    ? "relative w-full max-w-none -mt-12 px-4 pb-8 sm:-mt-16 md:px-8 xl:px-10"
    : "relative mx-auto max-w-5xl -mt-12 px-6 pb-10 sm:-mt-16";
}

export function BusinessPublicPageContent({
  slug,
  embedded = false,
  editable = false,
  previewOnly = false,
}: BusinessPublicPageContentProps) {
  const t = useTranslations("business");
  const router = useRouter();
  const access = useConsumerAccess();
  const { isFollowing, toggleFollow } = useBusinessFollows();
  const clientCart = useClientCart();
  const { data: business, isLoading, error } = useBusinessBySlug(slug);
  const { data: services = [] } = useServicesByBusinessId(business?.id);
  const { data: productsList = [] } = useProductsByBusinessId(business?.id);

  const selectionCount = clientCart.itemKeys.length;
  const businessIsFollowing = business ? isFollowing(business.slug) : false;

  const formatCategory = useCallback(
    (c: string) => (c === UNCATEGORIZED ? t("otherCategory") : c),
    [t],
  );

  const notifyComingSoon = useCallback(() => {
    toast.info(t("comingSoon"));
  }, [t]);

  const handleFollow = useCallback(() => {
    if (!business) return;
    if (access.isGuest) {
      toast.error(t("toast.followSignInRequired"), {
        action: {
          label: t("toast.followSignInCta"),
          onClick: () => router.push("/sign-in"),
        },
      });
      return;
    }
    if (!access.canFollowBusiness) {
      toast.error(t("toast.followNotAllowed"));
      return;
    }
    const added = toggleFollow(business.slug);
    toast.success(
      added ? t("toast.followAdded") : t("toast.followRemoved"),
    );
  }, [access.canFollowBusiness, access.isGuest, business, router, t, toggleFollow]);

  const handleMessage = useCallback(() => {
    if (!access.canSendMessage) {
      toast.error(t("toast.messageNotAllowed"));
      return;
    }
    notifyComingSoon();
  }, [access.canSendMessage, notifyComingSoon, t]);

  function handleShare() {
    if (typeof window === "undefined") return;
    const publicPath = `/business/${slug}`;
    const url = embedded
      ? `${window.location.origin}${publicPath}`
      : window.location.href;
    void navigator.clipboard.writeText(url).then(
      () => toast.success(t("toast.linkCopied")),
      () => toast.error(t("toast.copyFailed")),
    );
  }

  const handleAddToCart = useCallback(
    (entry: CatalogueItem) => {
      if (!access.canAddToCart) {
        if (access.isGuest) {
          toast.error(t("toast.cartSignInRequired"));
        } else {
          toast.error(t("toast.cartNotAllowed"));
        }
        return;
      }
      if (clientCart.isInCart(entry)) {
        toast.info(t("catalogue.alreadyInCart"));
        return;
      }
      clientCart.addToCart(entry);
      toast.success(t("catalogue.addedToCart"));
    },
    [access.canAddToCart, access.isGuest, clientCart, t],
  );

  const handleCheckout = useCallback(() => {
    if (!access.canAddToCart) {
      if (access.isGuest) {
        toast.error(t("toast.cartSignInRequired"));
      } else {
        toast.error(t("toast.cartNotAllowed"));
      }
      return;
    }
    notifyComingSoon();
    clientCart.clearCart();
  }, [access.canAddToCart, access.isGuest, clientCart, notifyComingSoon, t]);

  const handleHeaderCartClick = useCallback(() => {
    if (selectionCount === 0) {
      toast.info(t("selection.cartEmpty"));
      return;
    }
    router.push("/cart");
  }, [router, selectionCount, t]);

  const showChrome = !embedded && !editable;

  return (
    <BusinessPublicPageRoot>
      {showChrome ? (
        <BusinessPublicChrome
          onShare={handleShare}
          showBack
          cartCount={selectionCount}
          onCartClick={handleHeaderCartClick}
          account={<BusinessPublicHeaderAccount />}
        />
      ) : null}

      {isLoading ? (
        <div className="flex min-h-[50vh] items-center justify-center py-16">
          <p className="text-brand-muted">{t("loading")}</p>
        </div>
      ) : error || !business ? (
        <div className="flex min-h-[50vh] items-center justify-center py-16">
          <div className="text-center">
            <p className="mb-4 text-brand-muted">{t("notFound")}</p>
            <Link href="/">
              <Button>{t("backHome")}</Button>
            </Link>
          </div>
        </div>
      ) : editable ? (
        <EditableBusinessPageBody
          business={business}
          slug={slug}
          showChrome={showChrome}
          services={services}
          productsList={productsList}
          formatCategory={formatCategory}
          isFollowing={businessIsFollowing}
          showMessage={access.canSendMessage}
          onFollow={notifyComingSoon}
          onMessage={handleMessage}
          onMore={handleShare}
          previewOnly={previewOnly}
        />
      ) : (
        <ReadOnlyBusinessPageBody
          business={business}
          slug={slug}
          showChrome={showChrome}
          services={services}
          productsList={productsList}
          formatCategory={formatCategory}
          isFollowing={businessIsFollowing}
          showMessage={access.canSendMessage}
          onFollow={handleFollow}
          onMessage={handleMessage}
          onMore={handleShare}
          selectionCount={selectionCount}
          onCheckout={handleCheckout}
          onAddToCart={handleAddToCart}
          isItemInCart={clientCart.isInCart}
        />
      )}
    </BusinessPublicPageRoot>
  );
}

type PageBodyProps = Readonly<{
  business: BusinessPublic;
  slug: string;
  showChrome: boolean;
  services: Service[];
  productsList: Product[];
  formatCategory: (category: string) => string;
}>;

function EditableBusinessPageBody({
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
  onMore,
  previewOnly = false,
}: PageBodyProps & {
  isFollowing: boolean;
  showMessage: boolean;
  onFollow: () => void;
  onMessage: () => void;
  onMore: () => void;
  previewOnly?: boolean;
}) {
  const tEdit = useTranslations("dashboard.pages.workspace");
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
            onMore={onMore}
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
            onAddService={(category) => catalog.openCreate("service", { category })}
            onAddProduct={(category) => catalog.openCreate("product", { category })}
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
        kind={catalog.kind}
        editingId={catalog.editingId}
        form={catalog.form}
        setForm={catalog.setForm}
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

function ReadOnlyBusinessPageBody({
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
  onMore,
  selectionCount,
  onCheckout,
  onAddToCart,
  isItemInCart,
}: PageBodyProps & {
  isFollowing: boolean;
  showMessage: boolean;
  onFollow: () => void;
  onMessage: () => void;
  onMore: () => void;
  selectionCount: number;
  onCheckout: () => void;
  onAddToCart: (entry: CatalogueItem) => void;
  isItemInCart: (entry: CatalogueItem) => boolean;
}) {
  return (
    <>
      <div className={showChrome ? "pt-16" : undefined}>
        <BusinessProfileBanner banner={business.banner} />
        <main className={pageMainClassName(false)}>
          <BusinessProfileCard
            business={business}
            slug={slug}
            onFollow={onFollow}
            isFollowing={isFollowing}
            showMessage={showMessage}
            onMessage={onMessage}
            onMore={onMore}
          />
          <BusinessLocationExperienceSection
            business={business}
            slug={slug}
            services={services}
            products={productsList}
          />
          <BusinessCatalogueSection
            businessId={business.id}
            slug={slug}
            services={services}
            products={productsList}
            formatCategory={formatCategory}
            onAddToCart={onAddToCart}
            isItemInCart={isItemInCart}
          />
        </main>
      </div>
      <BusinessSelectionBar count={selectionCount} onCheckout={onCheckout} />
    </>
  );
}

function BusinessPublicPageRoot({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-col bg-brand-bg font-sans">
      {children}
    </div>
  );
}
