# Checkout and orders

Checkout now uses MongoDB orders and addresses. Redux keeps the current API responses in memory; orders and addresses are not restored from local storage. There is no order cache or new order worker.

## Environment

Fill these entries in `.env.local`, then restart `npm run dev`:

```dotenv
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_CURRENCY=pkr
```

Use your own `sk_test_...` secret and `pk_test_...` publishable key. The public key is embedded at build time, so rebuild production after changing it. Never put the secret key or webhook signing secret in a public variable. Live Stripe keys are intentionally rejected.

`MONGODB_URI` must connect to MongoDB Atlas or a replica set. Standalone MongoDB cannot run this checkout: the API returns a configuration error and does not fall back to partial writes. Keep `APP_ORIGIN` equal to the application's actual origin. Existing Redis configuration is used for rate limits and product stock cache invalidation, not for storing orders.

For local Stripe testing, authenticate the Stripe CLI and run:

```sh
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the CLI's signing secret into `STRIPE_WEBHOOK_SECRET`, then restart Next.js. For a hosted test site, configure its HTTPS webhook URL in the Stripe dashboard. Subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.expired`.

See [Stripe embedded Checkout](https://docs.stripe.com/payments/accept-a-payment?payment-ui=checkout&ui=embedded-page), [webhook signature verification](https://docs.stripe.com/webhooks/signature), and [MongoDB transactions](https://www.mongodb.com/docs/manual/core/transactions/).

## Request flow

`CheckoutForm.submit → SubmitCheckout → POST /api/orders → upsertOrder → account state`.

The server reads the authenticated user's cart. Shipping is allowlisted (Standard Rs250, Express Rs450, Collection free). Submitted totals only detect stale screens; the server calculates the actual charge. Product stock, publication, bundle eligibility, coupon expiry, discount, limits and customer reservations are checked again. Bundles and sale products never receive coupon discounts.

Order creation, stock deduction/reservation, coupon reservation, optional address save and cart update commit in one MongoDB transaction. Any failure rolls all these database writes back. A unique checkout key makes retries return the same order. A cart version rejects stale submissions, and stock updates require enough remaining stock across singles and bundles combined.

COD clears the cart after the order transaction commits. Delivery marks payment paid and converts the coupon reservation into a recorded redemption. Early cancellation restores stock and releases the reservation once. Coupon deletion is blocked while an order has a reservation; an admin can deactivate it instead.

Stripe first saves a pending order and locks its cart. The embedded Checkout Session uses the order ID as its Stripe idempotency key. A verified webhook retrieves the session from Stripe and compares mode, order, amount and currency. Only verified payment commits redemption and clears purchased cart entries. Duplicate requests/events cannot repeat stock changes or coupon counting. Expiry releases stock, coupon reservation and the cart lock; cart items remain available for retry. Viewing the order also reconciles its Stripe status if a webhook was delayed.

Stripe API calls are external to MongoDB and cannot be rolled back by a database transaction. An interrupted session-creation request can be retried from the same pending order. Its detail page provides resume and cancel actions. If session creation was interrupted and no session ID could be saved for over 23 hours, support must reconcile the payment before retrying, to avoid creating a second session beyond Stripe's idempotency window. Keep webhook delivery/retries enabled. No background order worker is added.

## Order records and management

Orders store a single items array with single/bundle grouping, quantity, product reference, public product ID, name, category, slug, one image, purchased price/original price, bundle percentage and per-item coupon savings. Shipping, address and totals are stored once at the order root. Full catalog records, description, specs, tags, stock, catalog flags, duplicate inventory/cart arrays and duplicated product snapshots are not stored. Price changes never rewrite purchased prices. Cart prices are snapshots retained for the cart's existing 72-hour lifetime; checkout validates stock and coupon availability but honours that cart price.

Payment records contain method (Stripe online payment or cash on delivery), payment status, amount in minor units, currency, session/intent references and paid time. Card brand/last-four metadata is not stored. A checkout key, order phase and coupon reservation state prevent duplicate orders, duplicate stock returns and repeated coupon usage.

Users can load their own orders and cancel unprocessed unpaid orders. Admins can load all orders, move statuses forward, edit tracking/courier and save internal notes. User responses omit internal admin notes. Paid Stripe cancellation/refunds need a separate refund workflow; this implementation deliberately blocks cancellation of paid orders. COD becomes paid when delivered; Stripe payment status cannot be manually marked paid by an admin.

## Verification

```sh
npm run typecheck
npm test
npm run test:orders-integration
npm run build
```

The order integration test starts an isolated temporary MongoDB replica set, uses a random Redis prefix and a separate Next build directory, and cleans up its data. It uses an SDK mock for Stripe API calls and the real Stripe webhook signature verifier. It cannot replace an end-to-end test with your own Stripe test keys. Set `MONGOD_TEST_BINARY` if `mongod` is installed somewhere other than the default Windows MongoDB 7 path.

## Card form loading

Select Stripe, complete the required address fields, accept the terms and click Continue to secure payment. The server creates a pending order and returns its Checkout Session client secret; the page then scrolls to the secure card form. Loading and server errors appear inline. A Stripe SDK loading failure offers Retry card form, which mounts the existing session again without creating an order. A pending cart also offers Resume secure payment.

If checkout reports that MongoDB requires replica-set transactions, the session has not been created yet. Configure an Atlas or replica-set MONGODB_URI; starting the Stripe listener alone does not resolve that database requirement.

The browser integration check exercises SDK initialization failure/retry and sends signed duplicate payment events against an isolated database with Stripe SDK test doubles. A real Stripe iframe/payment still requires your configured account keys and an operational replica set.
