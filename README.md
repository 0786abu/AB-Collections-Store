# AB Collections

Premium ecommerce frontend with a Next.js authentication backend. Branding is **AB Collections**, with the original white, graphite and champagne-gold palette, floating glass navbar and neumorphic controls.

## Run locally

Use Node.js 24 LTS and npm. Configure `.env.local`, MongoDB, Redis and the email worker using [Authentication setup](docs/authentication.md).

```bash
npm ci
npm run dev
```

Open `http://localhost:3000` on your computer. No preview service or hosted deployment is part of this package.

For production:

```bash
npm run build
npm start
```

## Stack

- Next.js **16.4.5**, App Router and TypeScript.
- React **19.3.0**, Tailwind CSS **4.3.3**, react-icons.
- Redux Toolkit **2.13.0**, react-redux, react-hot-toast.
- Same-origin Axios authentication API integration; MongoDB/Mongoose, JWT, bcrypt, Redis and BullMQ.
- Manrope variable font packaged through npm; no remote font request is needed.

`package-lock.json` locks the tested dependency versions. The package contains source and local assets; `node_modules`, build output and runtime data are excluded.

## Included pages

| Page                                                                  | Route                                     |
| --------------------------------------------------------------------- | ----------------------------------------- |
| Home                                                                  | `/`                                       |
| Shop, filtering and pagination                                        | `/shop`                                   |
| Product details: five-image gallery, specs, reviews, related products | `/product/[slug]`                         |
| Build a Bundle                                                        | `/build-a-bundle`                         |
| Cart                                                                  | `/cart`                                   |
| Checkout and confirmation                                             | `/checkout`, `/checkout/success`          |
| Wishlist                                                              | `/wishlist`                               |
| Dashboard                                                             | `/account`                                |
| Addresses                                                             | `/account/addresses`                      |
| Orders and shipment timeline                                          | `/account/orders`, `/account/orders/[id]` |
| Profile                                                               | `/account/profile`                        |
| About and Contact                                                     | `/about`, `/contact`                      |
| Sign in, register, recovery form                                      | `/login`, `/register`, `/forgot-password` |
| Comparison, FAQs, policy drafts                                       | `/compare`, `/help`, `/privacy`, `/terms` |

Desktop, tablet and mobile layouts share the same routes. On tablet/mobile, Shop exposes **Filters + Sort by**; Filters opens a rounded, neumorphic drawer. The mobile product grid stays at **two cards per row**.

## Structure

| Location                                                            | Responsibility                                                                                |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `src/app/`                                                          | Thin route files and layouts                                                                  |
| `src/components/home/`                                              | Separate homepage sections                                                                    |
| `src/components/shop/`, `product/`, `bundle/`, `cart/`, `checkout/` | Page sections and shopping UI                                                                 |
| `src/components/account/`, `about/`, `contact/`, `wishlist/`        | Account and content-page components                                                           |
| `src/components/ui/`, `shared/`, `layout/`                          | Shared controls, cards, overlays, navigation and footer                                       |
| `src/redux/slices/*.tsx`                                            | State and reducers                                                                            |
| `src/redux/actions/*.tsx`                                           | Typed `async (dispatch, getState)` actions with loading, try/catch/finally and toast messages |
| `src/redux/store.tsx`                                               | Redux Toolkit store and exported types                                                        |
| `src/redux/persistence.tsx`                                         | SSR-safe hydration and local persistence                                                      |
| `src/lib/pricing.ts`                                                | Bundle tiers, coupon eligibility and totals                                                   |
| `src/data/products.json`                                            | 50 editable catalog products                                                                  |
| `public/images/products/`                                           | 250 local WebP gallery images                                                                 |
| `docs/`                                                             | Design mapping, assets, architecture and integration guide                                    |

## Bundle and coupon rules

| Selected different products | Bundle discount |
| --------------------------- | --------------- |
| 2                           | 5%              |
| 3                           | 10%             |
| 4                           | 15%             |
| 5                           | 20%             |

A bundle contains **2–5 different eligible products**, and remains a single grouped wrapper in the cart, checkout and order details. Editing a bundle replaces its wrapper and retains its quantity. The builder’s initial three-product draft reproduces the reference page and can be reset.

Bundle percentages apply to the products’ displayed prices. A sale product can be selected for a bundle, as shown in the reference designs.

Coupons **never** add another discount to bundles or already discounted individual products. They apply only to full-price standalone items. This is recalculated in the cart and again when an order is placed.

- `WELCOME10`: 10% on eligible individual items.
- `AB15`: 15% when eligible individual items total at least Rs. 3,000.
- Delivery charges receive no coupon discount.
- An invalid code does not replace a valid active code.
- If cart changes remove coupon eligibility, the discount becomes zero and the summary explains it.
- Money calculations use integer paisa internally, then format in rupees.

The reference charging bundle is **Rs. 3,250.90**. The three-product builder is **Rs. 3,978.90**. A two-product bundle plus a separate Romoss cable is **Rs. 4,249.90 before delivery**.

## Static behavior

Authentication uses a real backend, including email-verified signup, login/logout, password recovery/change and profile APIs. Products and the Categories & brands catalog use database-backed APIs with Redis caching. Cart, coupons, saved addresses, checkout and user/admin orders now use database-backed APIs. Other unconverted admin operations retain their demonstration flows. See [Checkout setup](docs/checkout-setup.md) for MongoDB transactions and Stripe test keys. See docs/products.md for catalog migration and API details.

Wishlist, draft bundles, bundle editing, notification preferences and submitted reviews persist in the browser. Cart, saved addresses and orders are stored in MongoDB and loaded through authenticated APIs. Profile data is loaded from the backend. Only name/email/avatar are saved as an authentication display summary; JWTs stay in HttpOnly cookies. Contact submissions, selected attachments and newsletter interests are saved locally.

Signup requires email OTP verification before a 30-day JWT session is issued. Passwords are hashed with bcrypt on the server. Logout revokes all devices; password reset revokes existing sessions. Signup/reset emails are sent by a separate worker. Account/admin/checkout routes are protected. New authenticated accounts do not receive seeded sample identities, addresses or orders. Profile photos accept JPG/PNG/WebP up to 2 MB, are re-encoded on the server and uploaded to Cloudinary without Multer. See [Authentication architecture and setup](docs/authentication.md).

Shipment milestones come from saved order status changes; carrier tracking is not integrated. Checkout supports COD and embedded Stripe test payments with verified webhooks. Standard/Express/Collection shipping is fixed at Rs250/Rs450/free on the server.

The first ten products reproduce the supplied design catalog. Forty additional accessories expand it to 50 products. Each product has **five distinct WebP files**, and all website photography is local. Generated product photos are concept photography; manufacturer product-gallery sources are recorded in `docs/asset-manifest.json`. The extended PKR prices are static demonstration values.

## Validation

```bash
npm run typecheck
npm test
npm run format:check
npm run build
```

The 18 tests cover coupon exclusions, mixed-cart totals, all bundle tiers, the five-product limit, editing grouped bundles, quantities, order snapshots, address defaults, filtering and safe reload behavior. Production compilation and prerendering were checked. A browser screenshot comparison was not performed; no pixel-for-pixel browser verification is claimed.

Read [Design mapping](docs/design-map.md), [Architecture](docs/architecture.md) and [API integration](docs/api-integration.md) for the next development step.
