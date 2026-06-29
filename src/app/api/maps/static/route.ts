import { z } from "zod";
import {
  STATIC_MAP_DEFAULT_HEIGHT,
  STATIC_MAP_DEFAULT_WIDTH,
  STATIC_MAP_DEFAULT_ZOOM,
} from "@/domains/business/lib/map-embed";
import { STATIC_MAP_CACHE_CONTROL } from "@/domains/business/lib/map-static-cache";
import { renderStaticMapPreview } from "@/domains/business/server/map-static-preview";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  w: z.coerce.number().int().min(200).max(1280).default(STATIC_MAP_DEFAULT_WIDTH),
  h: z.coerce
    .number()
    .int()
    .min(120)
    .max(640)
    .default(STATIC_MAP_DEFAULT_HEIGHT),
  z: z.coerce.number().int().min(10).max(18).default(STATIC_MAP_DEFAULT_ZOOM),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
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
