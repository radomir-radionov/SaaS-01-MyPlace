import { revalidateHomePages } from "@/shared/lib/revalidation/public-catalog";

export const runtime = "nodejs";

/** Development-only helper to bust ISR catalog cache after manual DB changes. */
export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  revalidateHomePages();
  return Response.json({ ok: true });
}
