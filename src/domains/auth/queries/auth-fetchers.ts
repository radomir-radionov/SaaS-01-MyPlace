import type { PublicUser } from "@/domains/auth/types/public-user";

export async function fetchAuthMe(): Promise<PublicUser | null> {
  const res = await fetch("/api/auth/me", {
    credentials: "include",
    cache: "no-store",
  });
  if (res.status === 401) return null;
  if (!res.ok) {
    throw new Error("Failed to load session");
  }
  const data = (await res.json()) as { user: PublicUser };
  return data.user;
}
