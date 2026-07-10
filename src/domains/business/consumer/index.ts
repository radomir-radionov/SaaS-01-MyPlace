/**
 * Consumer-facing hooks for favorites, requests, and follows.
 *
 * Canonical implementations still live under `../hooks/` (historical
 * `use-client-*` names). Prefer importing from this folder for new code.
 */

export { useClientFavorites as useConsumerFavorites } from "../hooks/use-client-favorites";
export { useClientFavorites } from "../hooks/use-client-favorites";

export { useClientRequests as useConsumerRequests } from "../hooks/use-client-requests";
export { useClientRequests } from "../hooks/use-client-requests";

export { useBusinessFollows as useConsumerFollows } from "../hooks/use-business-follows";
export { useBusinessFollows } from "../hooks/use-business-follows";
