/** One year — static map URLs are keyed by lat/lon/size/zoom and do not change. */
export const STATIC_MAP_CACHE_MAX_AGE_SECONDS = 31_536_000;

export const STATIC_MAP_CACHE_CONTROL = `public, max-age=${STATIC_MAP_CACHE_MAX_AGE_SECONDS}, immutable`;
