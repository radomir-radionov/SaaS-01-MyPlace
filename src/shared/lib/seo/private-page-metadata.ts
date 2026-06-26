import type { Metadata } from "next";

import { PRIVATE_PAGE_ROBOTS } from "@/shared/lib/seo/constants";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";

type BuildPrivateShellMetadataInput = Readonly<{
  locale: string;
  href: string;
  title: string;
  description: string;
}>;

export async function buildPrivateShellMetadata({
  locale,
  href,
  title,
  description,
}: BuildPrivateShellMetadataInput): Promise<Metadata> {
  return buildLocalizedMetadata({
    locale,
    href,
    title,
    description,
    robots: PRIVATE_PAGE_ROBOTS,
  });
}
