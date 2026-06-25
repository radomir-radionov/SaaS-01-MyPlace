import { AuthSnapshotShell } from "@/domains/auth/components/auth-snapshot-shell";

type Props = Readonly<{
  children: React.ReactNode;
}>;

export default async function BusinessLayout({ children }: Props) {
  return <AuthSnapshotShell>{children}</AuthSnapshotShell>;
}
