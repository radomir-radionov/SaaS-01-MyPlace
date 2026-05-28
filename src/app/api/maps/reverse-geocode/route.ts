import { z } from "zod";
import { reverseGeocodeCoordinates } from "@/domains/business/server/maps-geocode";

const querySchema = z.object({
  lat: z.coerce.number().finite(),
  lon: z.coerce.number().finite(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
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
