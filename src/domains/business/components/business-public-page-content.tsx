"use client";

import type { ReactNode } from "react";
import { useCallback } from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useCreateOrOpenConversation } from "@/domains/chat/mutations";
import { ChatApiError } from "@/domains/chat/queries/api-client";
import { NO_BUSINESS_OWNER_ERROR } from "@/domains/chat/schemas";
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
import { BusinessSelectionBar } from "@/domains/business/components/business-selection-bar";
import { pageMainClassName } from "@/domains/business/components/business-public-page-layout";
import type { BusinessEditablePageBodyProps } from "@/domains/business/components/business-editable-page-body";

const BusinessEditablePageBody = dynamic(
  () =>
    import("@/domains/business/components/business-editable-page-body").then(
      (m) => m.BusinessEditablePageBody,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[50vh] items-center justify-center py-16">
        <Loader2 className="size-6 animate-spin text-brand-muted" aria-hidden />
      </div>
    ),
  },
);

export type BusinessPublicPageContentProps = Readonly<{
  slug: string;
  embedded?: boolean;
  editable?: boolean;
  /** Editor UI without persisting changes (shared demo preview). */
  previewOnly?: boolean;
}>;

export function BusinessPublicPageContent({
  slug,
  embedded = false,
  editable = false,
  previewOnly = false,
}: BusinessPublicPageContentProps) {
  const t = useTranslations("business");
  const router = useRouter();
  const access = useConsumerAccess();
  const createConversation = useCreateOrOpenConversation();
  const { isFollowing, toggleFollow } = useBusinessFollows();
  const clientCart = useClientCart();
  const { data: business, isLoading, error } = useBusinessBySlug(slug);
  const { data: services = [] } = useServicesByBusinessId(business?.id);
  const { data: productsList = [] } = useProductsByBusinessId(business?.id);

  const selectionCount = clientCart.itemKeys.length;
  const businessIsFollowing =
    business && access.canFollowBusiness
      ? isFollowing(business.slug)
      : false;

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
    if (!business) return;
    if (access.isGuest) {
      toast.error(t("toast.messageSignInRequired"), {
        action: {
          label: t("toast.messageSignInCta"),
          onClick: () => router.push("/sign-in"),
        },
      });
      return;
    }
    if (!access.canSendMessage) {
      toast.error(t("toast.messageNotAllowed"));
      return;
    }
    createConversation.mutate(
      { businessId: business.id },
      {
        onSuccess: (thread) => {
          router.push(`/messages?conversation=${thread.id}`);
        },
        onError: (error) => {
          if (
            error instanceof ChatApiError &&
            error.code === NO_BUSINESS_OWNER_ERROR
          ) {
            toast.error(t("toast.messageNoOwner"));
            return;
          }
          toast.error(t("toast.messageOpenError"));
        },
      },
    );
  }, [
    access.canSendMessage,
    access.isGuest,
    business,
    createConversation,
    router,
    t,
  ]);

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

  const editableBodyProps: BusinessEditablePageBodyProps | null =
    business && editable
      ? {
          business,
          slug,
          showChrome,
          services,
          productsList,
          formatCategory,
          isFollowing: businessIsFollowing,
          showMessage: access.canSendMessage || access.isGuest,
          onFollow: notifyComingSoon,
          onMessage: handleMessage,
          onMore: handleShare,
          previewOnly,
        }
      : null;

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
      ) : editable && editableBodyProps ? (
        <BusinessEditablePageBody {...editableBodyProps} />
      ) : (
        <ReadOnlyBusinessPageBody
          business={business}
          slug={slug}
          showChrome={showChrome}
          services={services}
          productsList={productsList}
          formatCategory={formatCategory}
          isFollowing={businessIsFollowing}
          showMessage={access.canSendMessage || access.isGuest}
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
