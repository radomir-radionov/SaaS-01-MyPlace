import { preload } from "react-dom";
import { HydrationBoundary } from "@tanstack/react-query";

import { DashboardPageWorkspaceContent } from "@/domains/business/components/dashboard-page-workspace-content";
import { PageWorkspaceLcpDocumentImage } from "@/domains/business/components/page-workspace-lcp-document-image";
import { getBusinessBannerImageProps } from "@/domains/business/lib/business-banner-image";
import { prefetchPageWorkspace } from "@/domains/business/server/page-workspace-prefetch";

type PageWorkspacePrefetchedShellProps = Readonly<{
  slug: string;
}>;

/** Streams page-workspace TanStack state and LCP preload for /pages/[slug]. */
export async function PageWorkspacePrefetchedShell({
  slug,
}: PageWorkspacePrefetchedShellProps) {
  const prefetch = await prefetchPageWorkspace(slug);

  if (prefetch?.lcpImageUrl) {
    const { props } = getBusinessBannerImageProps({
      src: prefetch.lcpImageUrl,
      priority: true,
    });
    preload(props.src, {
      as: "image",
      fetchPriority: "high",
      imageSrcSet: props.srcSet,
      imageSizes: props.sizes,
    });
  }

  return (
    <HydrationBoundary state={prefetch?.dehydratedState}>
      {prefetch?.lcpImageUrl ? (
        <PageWorkspaceLcpDocumentImage src={prefetch.lcpImageUrl} />
      ) : null}
      <DashboardPageWorkspaceContent
        slug={slug}
        initialBusiness={prefetch?.business}
        initialServices={prefetch?.services}
        initialProducts={prefetch?.products}
      />
    </HydrationBoundary>
  );
}
