import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { ForgotPasswordFormClient } from "@/domains/auth/components/forgot-password-form-client";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth" });

  return buildPrivateShellMetadata({
    locale,
    href: "/forgot-password",
    title: t("metaForgotTitle"),
    description: t("metaForgotDescription"),
  });
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordFormClient />;
}
