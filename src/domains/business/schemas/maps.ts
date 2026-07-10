import { z } from "zod";
import {
  STATIC_MAP_DEFAULT_HEIGHT,
  STATIC_MAP_DEFAULT_WIDTH,
  STATIC_MAP_DEFAULT_ZOOM,
} from "@/domains/business/lib/map-embed";

export const mapsGeocodeQuerySchema = z.object({
  address: z.string().trim().min(3).max(300),
});

export type MapsGeocodeQuery = z.infer<typeof mapsGeocodeQuerySchema>;

export const mapsReverseGeocodeQuerySchema = z.object({
  lat: z.coerce.number().finite(),
  lon: z.coerce.number().finite(),
});

export type MapsReverseGeocodeQuery = z.infer<
  typeof mapsReverseGeocodeQuerySchema
>;

export const mapsStaticQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  w: z.coerce
    .number()
    .int()
    .min(200)
    .max(1280)
    .default(STATIC_MAP_DEFAULT_WIDTH),
  h: z.coerce
    .number()
    .int()
    .min(120)
    .max(640)
    .default(STATIC_MAP_DEFAULT_HEIGHT),
  z: z.coerce.number().int().min(10).max(18).default(STATIC_MAP_DEFAULT_ZOOM),
});

export type MapsStaticQuery = z.infer<typeof mapsStaticQuerySchema>;
