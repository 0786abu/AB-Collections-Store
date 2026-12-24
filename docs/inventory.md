# Stock adjustments

Admins can restock or remove stock from the inventory page. Each manual adjustment saves the product reference/name, previous and new stock, quantity change, reason, optional note, admin reference/name and timestamps in `StockAdjustment`.

- `POST /api/admin/inventory`: accepts `productId`, current product `version`, signed integer `delta`, `reason` and optional `note`. Authentication, admin access, origin, request size, quantity and reason are checked on the server. Before/after values, date and admin identity come from the server.
- Stock and history save in one MongoDB transaction. Both roll back if either save fails. MongoDB must support transactions (Atlas or a replica set). Negative stock and stale product versions are rejected.
- `GET /api/admin/inventory?page=1`: returns ten history records per page, newest first. Optional `productId` filters the history for the product detail page. Deleted products retain their historical name.
- History is fetched separately with Redux Toolkit and is not cached in Redis or browser storage. Successful adjustments update Redux with the returned stock, refresh history and invalidate product caches.

This history records manual inventory adjustments. Automatic stock changes during checkout/cancellation continue through the existing order flow.
