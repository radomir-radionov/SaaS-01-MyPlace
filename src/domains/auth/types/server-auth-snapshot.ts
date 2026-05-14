import type { PublicUser } from "@/domains/auth/types/public-user";

/** Serializable session hint from RSC for hydrating `/api/auth/me` on the client. */
export type ServerAuthSnapshot = Readonly<{
  user: PublicUser | null;
  resolvedAtMs: number;
}>;
