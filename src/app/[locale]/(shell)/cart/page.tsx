import { redirect } from "next/navigation";
import { getPathname } from "@/shared/i18n/navigation";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

/** Legacy route — cart was renamed to favorites. */
export default async function CartRedirectPage({ params }: PageProps) {
  const { locale } = await params;
  redirect(await getPathname({ locale, href: "/favorites" }));
}
