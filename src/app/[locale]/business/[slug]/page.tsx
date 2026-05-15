"use client";

import { useParams } from "next/navigation";

import { BusinessPublicPageContent } from "@/domains/business/components/business-public-page-content";

export default function BusinessPublicPage() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";

  return <BusinessPublicPageContent slug={slug} />;
}
