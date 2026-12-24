# Wishlist

Wishlist records contain only `user` and `product` references, plus `_id`, `createdAt` and `updatedAt`. The unique `(user, product)` index prevents duplicate saves; another index supports recently saved ordering. Redis and browser persistence are not used for wishlist records.

All routes require an active authenticated account. The user comes from the verified session, never from request input. User records are not populated or returned.

| Method | Route                     | Input                                  | Result                                                |
| ------ | ------------------------- | -------------------------------------- | ----------------------------------------------------- |
| GET    | `/api/wishlist`           | `page`, optional `category` and `sort` | Up to 12 populated products, pagination and saved IDs |
| GET    | `/api/wishlist?idsOnly=1` | None                                   | Lightweight saved product IDs for hearts and counters |
| POST   | `/api/wishlist`           | `{ "productId": "..." }`               | Saved product details; repeated saves are idempotent  |
| DELETE | `/api/wishlist`           | `{ "productId": "..." }`               | Removes only the signed-in user's matching record     |

Legacy public product IDs and MongoDB product IDs are supported. Product prices, images and stock come from live product records. Hidden/deleted products are excluded. Category and price sorting happen before pagination. Responses are private and `no-store`.

Components pass only the product ID to separate Redux actions. The wishlist slice stores membership IDs, the current product page, errors and per-product pending flags. Saving/removing updates state immediately, then silently refreshes an already loaded page. Deleting the final item on a page moves back to a populated page. Logout/account changes clear wishlist state and invalidate outstanding responses.

The wishlist page uses 12 cards per page, skeletons, error/retry handling and existing category/sort controls. Bulk add-to-cart operates on the visible page or its selected items. Product cards, product detail, cart hearts, navbar and account counts share the same state.

Run `npm test` for action/state checks. For isolated API checks in PowerShell:

```powershell
$env:ORDER_TEST_WISHLIST_ONLY='true'
npm run test:orders-integration
```

The integration harness uses disposable users, products and a local replica set rather than the configured application's database.
