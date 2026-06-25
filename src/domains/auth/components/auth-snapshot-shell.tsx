import { AuthSnapshotProvider } from "@/domains/auth/components/auth-snapshot-provider";
import { getOptionalAuthSnapshot } from "@/domains/auth/server/get-server-auth-snapshot";

type AuthSnapshotShellProps = Readonly<{
  children: React.ReactNode;
}>;

/**
 * Seeds TanStack auth cache for browse/public chrome when a session cookie exists.
 * Skips Supabase `getUser()` for guests so ISR/SSR pages stay cheap for crawlers.
 */
export async function AuthSnapshotShell({ children }: AuthSnapshotShellProps) {
  const snapshot = await getOptionalAuthSnapshot();

  return (
    <AuthSnapshotProvider snapshot={snapshot}>{children}</AuthSnapshotProvider>
  );
}
