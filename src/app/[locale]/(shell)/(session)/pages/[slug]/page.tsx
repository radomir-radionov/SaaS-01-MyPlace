import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageWorkspacePrefetchedShell } from "@/domains/business/components/page-workspace-prefetched-shell";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";
import { Skeleton } from "@/shared/components/ui/skeleton";

type PageProps = Readonly<{
  params: Promise<{ locale: string; slug: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });

  return buildPrivateShellMetadata({
    locale,
    href: `/pages/${slug}`,
    title: t("pages.workspace.metaTitle"),
    description: t("pages.workspace.metaDescription"),
  });
}

function PageWorkspaceFallback() {
  return (
    <section aria-busy="true" className="flex min-h-0 flex-1 flex-col gap-2 pt-2">
      <div className="sticky top-16 z-20 -mx-3 flex min-h-14 items-center justify-between gap-2 border-b px-3 sm:min-h-16 md:top-0 md:-mx-5 md:px-5">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="flex gap-1.5 sm:gap-2">
          <Skeleton className="size-8 rounded-full sm:h-8 sm:w-24" />
          <Skeleton className="size-8 rounded-full sm:h-8 sm:w-32" />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden rounded-lg border bg-muted/20 p-4 sm:p-6">
        <div className="space-y-6">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    </section>
  );
}

export default async function PageWorkspacePage({ params }: PageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  return (
    <Suspense fallback={<PageWorkspaceFallback />}>
      <PageWorkspacePrefetchedShell slug={slug} />
    </Suspense>
  );
}
