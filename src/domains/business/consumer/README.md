# Business consumer surface

Organization folder for shopper-side hooks (favorites, requests, follows).

Canonical implementations remain under `../hooks/` with historical `use-client-*`
names. New code should prefer the aliases here:

| Prefer | Re-exports |
| ------ | ---------- |
| `useConsumerFavorites` | `../hooks/use-client-favorites` |
| `useConsumerRequests` | `../hooks/use-client-requests` |
| `useConsumerFollows` | `../hooks/use-business-follows` |

Existing imports of `useClientFavorites` / etc. do not need to change.
