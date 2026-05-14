import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { toPublicUser } from "@/domains/auth/server/public-user";
import type { ServerAuthSnapshot } from "@/domains/auth/types/server-auth-snapshot";

export async function getServerAuthSnapshot(): Promise<ServerAuthSnapshot> {
  const user = await getSessionUser();
  return {
    user: user ? toPublicUser(user) : null,
    resolvedAtMs: Date.now(),
  };
}
