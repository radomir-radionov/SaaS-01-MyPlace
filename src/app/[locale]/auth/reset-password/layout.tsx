import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

type Props = Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });

  return buildPrivateShellMetadata({
    locale,
    href: "/auth/reset-password",
    title: t("metaResetPasswordTitle"),
    description: t("metaResetPasswordDescription"),
  });
}

export default function ResetPasswordLayout({ children }: Props) {
  return children;
}
