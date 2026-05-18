import { z } from "zod";
import { buildStaticMapImageUrl } from "@/domains/business/lib/map-embed";
import { geocodeAddress } from "@/domains/business/server/maps-geocode";

const querySchema = z.object({
  address: z.string().trim().min(3).max(300),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    address: searchParams.get("address") ?? "",
  });

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid address query" },
      { status: 400 },
    );
  }

  try {
    const coordinates = await geocodeAddress(parsed.data.address);
    if (!coordinates) {
      return Response.json({ error: "Address not found" }, { status: 404 });
    }

    return Response.json({
      ...coordinates,
      imageUrl: buildStaticMapImageUrl(coordinates.lat, coordinates.lon),
    });
  } catch (error) {
    console.error("[api/maps/geocode] GET failed:", error);
    return Response.json({ error: "Geocoding failed" }, { status: 500 });
  }
}
