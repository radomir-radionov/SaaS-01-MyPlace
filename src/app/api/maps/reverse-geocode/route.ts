import { mapsReverseGeocodeQuerySchema } from "@/domains/business/schemas/maps";
import { reverseGeocodeCoordinates } from "@/domains/business/server/maps-geocode";
import { enforceMapsGeocodeRateLimits } from "@/shared/lib/abuse/maps-abuse-guards";

export async function GET(request: Request) {
  const limited = await enforceMapsGeocodeRateLimits(request);
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const parsed = mapsReverseGeocodeQuerySchema.safeParse({
    lat: searchParams.get("lat"),
    lon: searchParams.get("lon"),
  });

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid coordinates" },
      { status: 400 },
    );
  }

  try {
    const result = await reverseGeocodeCoordinates(
      parsed.data.lat,
      parsed.data.lon,
    );
    if (!result) {
      return Response.json({ error: "Location not found" }, { status: 404 });
    }

    return Response.json(result);
  } catch (error) {
    console.error("[api/maps/reverse-geocode] GET failed:", error);
    return Response.json({ error: "Reverse geocoding failed" }, { status: 500 });
  }
}
