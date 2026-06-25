import { setRequestLocale } from "next-intl/server";

import { AuthSnapshotShell } from "@/domains/auth/components/auth-snapshot-shell";
import { DashboardLayout } from "@/domains/business/components/dashboard-layout";

type Props = Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>;

export default async function ShellLayout({ children, params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AuthSnapshotShell>
      <DashboardLayout>{children}</DashboardLayout>
    </AuthSnapshotShell>
  );
}
