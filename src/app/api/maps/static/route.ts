import { mapsStaticQuerySchema } from "@/domains/business/schemas/maps";
import { STATIC_MAP_CACHE_CONTROL } from "@/domains/business/lib/map-static-cache";
import { renderStaticMapPreview } from "@/domains/business/server/map-static-preview";
import { enforceMapsStaticRateLimits } from "@/shared/lib/abuse/maps-abuse-guards";

export async function GET(request: Request) {
  const limited = await enforceMapsStaticRateLimits(request);
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const parsed = mapsStaticQuerySchema.safeParse({
    lat: searchParams.get("lat"),
    lon: searchParams.get("lon"),
    w: searchParams.get("w") ?? undefined,
    h: searchParams.get("h") ?? undefined,
    z: searchParams.get("z") ?? undefined,
  });

  if (!parsed.success) {
    return Response.json({ error: "Invalid map query" }, { status: 400 });
  }

  const { lat, lon, w: width, h: height, z: zoom } = parsed.data;

  try {
    const result = await renderStaticMapPreview({
      lat,
      lon,
      width,
      height,
      zoom,
    });

    if (!result) {
      return Response.json({ error: "Map preview unavailable" }, { status: 502 });
    }

    return new Response(result.buffer, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": STATIC_MAP_CACHE_CONTROL,
        "X-Map-Provider": result.provider,
      },
    });
  } catch (error) {
    console.error("[api/maps/static] GET failed:", error);
    return Response.json({ error: "Map preview failed" }, { status: 500 });
  }
}
