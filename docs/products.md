# Products

Admin products and catalog labels use MongoDB through protected Next.js APIs. Forms keep files locally, actions perform requests and show toasts, and the admin slice stores successful server responses. Product, category, brand and attribute records are not restored from localStorage. Other dashboard modules remain on their existing implementation.

## Shared catalog

Catalog.ts defines the single Catalog schema/collection for categories, brands and attributes. Records contain name, type (category/brand/attribute), an automatically generated slug, active, timestamps and a document version. Category records additionally require image.url and image.publicId for Cloudinary cleanup. Brands and attributes cannot have images. Category.ts is only a compatibility re-export of Catalog; it defines no separate schema or model.

The unique index is {type:1, slug:1}, allowing the same name in different groups while rejecting duplicates within a group. Another index covers type/active/name. Names are limited to 60 characters and must form a nonempty slug other than all. Reads are capped at 1500 records, with at most 500 records per type through the new create API.

| Method | URL                              | Purpose                                               |
| ------ | -------------------------------- | ----------------------------------------------------- |
| GET    | /api/catalog                     | Public grouped categories, brands and attributes      |
| GET    | /api/admin/catalog               | Authenticated admin grouped records with IDs/versions |
| POST   | /api/admin/catalog               | Add one category, brand or attribute                  |
| PUT    | /api/admin/catalog/:id           | Edit the name, active state or category image         |
| DELETE | /api/admin/catalog/:id?version=0 | Delete an unused catalog record                       |

Both GET responses contain three separate arrays: categories, brands and attributes. Public records omit IDs, versions and Cloudinary public IDs; only categories include image URLs. Public responses include active records only. Admin data includes inactive records for editing. Each admin read checks current admin authentication before accessing the shared admin cache.

Create/edit use multipart FormData: data contains {name,type,active?} or {name,type,active?,version}, and image0 contains the optional replacement image (required when creating a category). The type cannot change on edit. Existing exact-origin checks, current admin authorization, rate limits, upload byte validation, strict input allowlists and stale-version checks protect mutations. JPG/PNG/WebP images are decoded, limited to 5 MB and 20 million pixels, re-encoded WebP and stored under ab-collections/categories. Replaced/deleted/failed-save assets are cleaned up.

GetCatalog loads all groups with one admin API request. CreateCatalogItem, UpdateCatalogItem and DeleteCatalogItem perform requests/toasts in try/catch/finally, then update the corresponding array through synchronous slice reducers. All three Catalog tabs use database CRUD with loading, error and success states. The old category-only URLs/actions remain compatible and are explicitly restricted to type=category in the same collection.

The homepage CategoriesSection fetches /api/catalog server-side under Suspense and renders only data.categories, including category images and /shop/<slug> links. Brands and attributes never become category cards. Shop category tabs, brand dropdowns and attribute/connector dropdowns use the corresponding saved active names, without images. Product forms select saved categories/brands and suggest saved attributes for product tags. Product APIs verify the category and brand; an unchanged inactive brand can remain on an existing product.

Public and admin catalog responses have separate generation-scoped Redis keys ending catalog:public and catalog:admin, with a 3600-second TTL. A miss queries MongoDB and caches the grouped response. Every catalog create/edit/delete and every guarded product mutation rotates the shared product generation, invalidating both catalog caches, shop options, filtered/paginated products and homepage/detail caches. Old keys expire naturally. Reads during pending writes bypass caching; they cannot fill a later generation. Existing HTTP rate limits still require Redis.

Standalone MongoDB remains supported. Renaming a category or brand updates matching products automatically and increments their versions. Deleting an in-use label still returns 409; renaming an in-use attribute also remains blocked. Category image changes and brand active toggles remain available while in use. A shared Redis catalog lock serializes these checks with product saves; conflicting writes return 409 and abandoned locks expire after 120 seconds. No MongoDB transactions are required.

For initial migration run node --env-file=.env.local --import tsx scripts/seed-catalog.ts. It copies legacy category records into Catalog with their existing IDs, versions and image ownership intact; imports existing product brands and tags; and supplies existing default category/attribute labels. Existing Catalog records are not overwritten. The old categories collection is retained as a backup and is not read by the application. Run migration for initial setup, not every startup: seed commands can re-add deleted default labels. The migration has already been applied to the configured development database. The older seed:categories command now writes category records into Catalog too.

## APIs

| Method | URL                                 | Purpose                                  |
| ------ | ----------------------------------- | ---------------------------------------- |
| GET    | `/api/admin/products?page=1`        | Admin list, 100 records per request      |
| POST   | `/api/admin/products`               | Create                                   |
| GET    | `/api/admin/products/:id`           | Admin detail                             |
| PUT    | `/api/admin/products/:id`           | Edit                                     |
| PATCH  | `/api/admin/products/:id`           | Change publication or stock              |
| DELETE | `/api/admin/products/:id?version=0` | Permanently delete                       |
| GET    | `/api/products`                     | Public filtered list, 8 records per page |
| GET    | `/api/products/:slug`               | Public published product                 |

Admin APIs verify the session against the current database user and require the admin role. Mutations verify the configured origin, limit requests through Redis, validate allowlisted input, and reject stale versions. IDs in admin URLs are MongoDB IDs. The public DTO preserves imported catalog IDs so existing product links/references still work.

Create/edit accept multipart FormData with `data` containing product JSON and optional `image0` through `image4` files. Existing image URLs may only reference images already attached to that product. The browser cannot assign Cloudinary public IDs, database IDs, timestamps, or slugs. A `version` from the last response is required for edits; stale edits return 409. Use document `save()` so slug generation, publication validation and optimistic concurrency run.

Images allow JPG/PNG/WebP, up to 5 MB each and 20 million decoded pixels. The server decodes, strips metadata, resizes and converts them to WebP, then uploads them to Cloudinary. Drafts allow fewer than five images; publishing requires five and a description. The cover is the first image. Replaced/deleted images and failed-save uploads are cleaned up. Cleanup retries twice; persistent provider failures log the owned public ID for operator retry. No image cleanup worker is introduced.

## Partner products

Product detail responses include `product`, `partner` and `relatedProducts` together. Related recommendations are queried on the server, exclude the current product, require published/in-stock products and match brand OR category. Priority is both matches, category match, then brand match, with newest records first within each group. Queries fetch at most four records in total and do not fill remaining places with unrelated products. The detail page receives this array as props and hides the related section when it is empty. Partner selection is independent of these recommendations.

Each Product stores `partnerProduct` (a nullable Product ObjectId reference) and `partnerEnabled` (default false). Pairing is one-way. `PUT /api/admin/products/:id/partner` accepts only these fields and the main product's current `version`. It checks current admin authorization, origin, rate limit, input and optimistic concurrency. Self-pairing and missing targets are rejected. Enabling requires both products to be published, bundle eligible and in stock. Pausing preserves the reference; clearing sets it to null.

The Partner products page uses the database product list and a searchable eligible-product picker. The Product links tab also supports choosing, saving, enabling/disabling and clearing a partner directly. `SavePartner` owns requests, toasts and loading cleanup; the slice updates the product and its saved-pair entry from the response. Pair entries are not restored from demo/localStorage data.

The public detail page and single-product API resolve only the selected reference and use current database prices/images. Disabled, unavailable, unpublished or ineligible pairs are hidden without choosing an automatic replacement. Deleting a product clears existing inbound references and disables those pairings, incrementing their versions. Existing products start without an enabled pairing until an admin configures one. Regular product editing preserves partner settings.

## Server-rendered shop

`/shop`, `/shop/chargers`, `/shop/anker`, and `/shop/chargers/anker` use the same ShopView. One path segment resolves to category first, otherwise brand; two segments mean category then brand. Category and brand slugs must be distinct for unambiguous single-segment URLs. Category, brand and attribute options come from active Catalog records in MongoDB, including labels without published products.

The server reads connector, condition, maxPrice, deals, query, collection, sort and page query parameters, builds an allowlisted MongoDB filter, and passes the selected page of products to the view. Public results exclude drafts and archived products. Filter changes reset pagination. Sorting and page changes navigate through the server; reload/back retain URL state. SSR remains dynamic and uses the application Redis caches below.

## Homepage collections

`GET /api/products/collections/new`, `/api/products/collections/best` and `/api/products/collections/premium` each contain their own database query, public response mapping and Redis cache logic directly inside their route handler. Each returns up to four newest published, in-stock products with its matching `newArrival`, `bestSeller` or `premium` flag. Empty collections return an empty array. The best-seller endpoint also accepts the existing `category=all|charging|protection|audio` tabs.

The three homepage sections are async Server Components. Each fetches its own API using `APP_ORIGIN`, with `cache: 'no-store'` and a request timeout. Set `APP_ORIGIN` to the reachable application origin behind the deployment proxy. HomePage wraps each section in a separate Suspense boundary with a matching skeleton; an empty collection hides its section and a failed request shows a short unavailable message. Best-seller tabs use server navigation links. Product cards retain their existing client interactions.

The section links open `/shop?collection=new`, `/shop?collection=best` or `/shop?collection=premium`. Desktop and mobile collection checkboxes reflect that URL, preserve other filters and reset pagination when changed. Reset clears the collection too.

Homepage keys end in `home:new`, `home:best:<category>` and `home:premium` under the shared product cache generation, with a 3600-second TTL. A miss queries MongoDB and fills only that section's cache. Every guarded product create, edit, stock/publication change, delete or pairing change rotates the generation, invalidating all three homepage collections even when the changed product belongs to another collection. Old entries expire naturally; subsequent requests fill the new generation. Direct database changes must also use the existing product write guard.

## Shared product cache behavior

`src/backend/products.ts` keeps the cache read/database fallback/cache write logic separately inside the shop, product detail and related-products functions. `src/backend/utils/productCache.ts` contains only the shared cache version/write guard. The existing Redis connection is reused; no new packages or required configuration are added.

All cached data has a **3600 second TTL**. Shop keys include normalized category, brand, connector, condition, deals, search, price limit, collection, sorting, requested page and page size. Equivalent query parameter orders use the same key. Each shop entry contains only that page's products plus count/pagination/options. Shop category/brand options have their own versioned cache.

Detail entries contain the public product and its selected partner. Related products have a separate key, including empty results. A detail request checks the detail entry first, then independently checks the related entry. Either cache can miss without forcing the other to reload. No complete unrelated catalog is loaded into Redis to paginate in the browser. Admin responses stay uncached.

Create/edit, stock/publication changes, delete, pairing changes and the seed command mark a write before changing MongoDB. While any write is in progress, readers bypass existing caches and do not populate them. The write finishes by atomically rotating a shared generation and removing its marker. All previous shop/filter/page, detail, partner and related results then become unreachable; old data keys expire naturally after their TTL. A query started under an old generation cannot fill the new generation. This deliberately invalidates broadly so changes to a related/partner product also refresh other detail pages that use it.

Cache read/write failures fall back to MongoDB in the data functions; existing HTTP API rate-limit checks still depend on Redis. Writes require the Redis write guard before changing data. If a process crashes mid-write or final invalidation cannot finish, the non-expiring write marker keeps caching bypassed rather than serving stale entries. This is logged. Operations must confirm no product writes are active, rotate the control hash's `generation` to a fresh UUID and remove only abandoned `write:*` fields to restore caching; never clear shared auth Redis with FLUSHDB/FLUSHALL. Preserve the control hash with a non-evicting Redis policy. Direct/manual database edits must use this write guard too; automatic detection of external MongoDB changes is outside this implementation.

## Existing catalog

```powershell
node --env-file=.env.local --import tsx scripts/seed-products.ts
```

The script reads `.env.local`, creates product indexes and inserts missing catalog items. Existing matching legacy IDs, SKUs or slugs are skipped; existing products are never overwritten. Imported images continue using the existing `/public/images/products` assets. New/replaced images use Cloudinary. Re-running the import will re-add a deleted seed item, so run it for initial import rather than on every startup.

Existing Cloudinary, MongoDB, JWT, APP_ORIGIN and Redis environment variables are reused. Configure the deployment proxy to accept the 26 MB multipart request limit and allow enough time for five uploads plus cleanup. No additional dependencies or secrets are required.

## Verification

```powershell
npm run typecheck
npm test
npm run build
npm run test:products-integration
```

The integration runner uses a separate randomly named database on the configured MongoDB server, separate Redis keys with expiring test prefixes, and a separate production server port. It mocks Cloudinary only in that child process. Its temporary database is dropped in `finally`; the configured application's database is not modified. The MongoDB test user needs permission to create/drop that temporary database. Build before running it.

Set `PRODUCT_TEST_TURBOPACK=true` when running the integration command to test development mode instead. It uses `.next-products-test` and a separate port, leaving the normal dev server running. Generated TypeScript references are restored after this mode finishes. The pairing action uses a direct named function export and direct imports in both screens so it does not rely on a re-export through the demo actions module.

The API audit heuristic flags Redis's fixed Lua `eval` and some imported validation/auth checks. The Lua code is a constant with parameterized keys/arguments, and product handlers explicitly check current authentication/admin authorization. These findings require manual review rather than removal of those protections.

Cart/checkout, other homepage widgets, bundle pricing configuration and other dashboard backend conversions retain their existing data flows. Saving a partner does not convert the existing bundle/cart checkout flow into a server-validated order flow.

## Bundle eligible products

GET /api/products/bundle-eligible queries published products with bundleEligible=true and stock>0, sorted newest first. It caches the public product array under the current product generation's bundle-eligible key for 3600 seconds. Cache misses query MongoDB; all existing guarded product mutations (including eligibility edits) rotate the generation so the next read gets fresh data. Catalog renames invalidate this cache too.

build-a-bundle/page.tsx fetches this API on the server using APP_ORIGIN with no-store and a timeout, then passes products to BundleBuilder, its slots and its summary. The page remains dynamically server-rendered. The picker shows six products initially; Show more reveals more of the loaded array and Show less returns to six. There is no pagination. Categories derive from eligible products. Missing/removed selections are discarded. Selection actions and displayed totals use the supplied current product data instead of resolving new products against the demo catalog. Cart persistence/checkout remain their existing implementation and are not a server-validated bundle order flow.

Category and brand rename handlers share saveCatalogRename, protected by the existing catalog lock and cache write guard. It validates uniqueness before changing products, updates only matching IDs and increments product versions, then saves the label. A caught failure rolls product names back. Standalone MongoDB cannot make these multiple writes crash-atomic: if the process stops mid-rename, retry the original rename after the lock expires, then follow the existing abandoned-write-guard recovery procedure once database consistency is confirmed. Do not manually clear caches while an interrupted rename is unresolved.
