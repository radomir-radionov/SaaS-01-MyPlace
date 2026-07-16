import { setRequestLocale } from "next-intl/server";

import { AuthSnapshotShell } from "@/domains/auth/components/auth-snapshot-shell";
import { ConsumerSavedShellProvider } from "@/domains/business/components/consumer-saved-shell-provider";
import { DashboardLayout } from "@/domains/business/components/dashboard-layout";
import { getConsumerSavedShellSnapshot } from "@/domains/business/server/get-consumer-saved-shell-snapshot";

type Props = Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>;

export default async function ShellLayout({ children, params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const consumerSavedSnapshot = await getConsumerSavedShellSnapshot();

  return (
    <AuthSnapshotShell>
      <ConsumerSavedShellProvider snapshot={consumerSavedSnapshot}>
        <DashboardLayout>{children}</DashboardLayout>
      </ConsumerSavedShellProvider>
    </AuthSnapshotShell>
  );
}
