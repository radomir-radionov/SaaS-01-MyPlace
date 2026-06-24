import {setRequestLocale} from "next-intl/server";
import {DashboardLayout} from "@/domains/business/components/dashboard-layout";

export const dynamic = "force-dynamic";

type Props = Readonly<{
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}>;

export default async function ShellLayout({children, params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  return <DashboardLayout>{children}</DashboardLayout>;
}
