# Integrating your API

All current actions use `staticRequest`, and the application works without a backend. Keep the existing page components and Redux slices while replacing the request inside each action.

## Axios client

Copy `.env.example` to `.env.local` and set your server URL:

```dotenv
NEXT_PUBLIC_BASE_URL=http://localhost:5000
```

`src/lib/api.ts` exports an Axios instance with that base URL, JSON headers and `withCredentials: true`.

For example, replace the static registration request inside `RegisterUser` with:

```tsx
const { data } = await api.post('/api/auth/register', user);
dispatch(setUser(data.user));
toast.success(data.message);
onSuccess();
router.push('/account');
localStorage.setItem('ab_collections_user_email', JSON.stringify(data.user.email));
```

Import `api` from `@/lib/api`. Keep the surrounding loading, try/catch and finally blocks. Change the success route to your OTP screen when that endpoint requires verification.

## Suggested endpoint mapping

These are proposed paths, not calls to an existing server.

| Action / feature                         | Proposed API                                                 |
| ---------------------------------------- | ------------------------------------------------------------ |
| `GetProducts`                            | `GET /api/products`                                          |
| Product detail                           | `GET /api/products/:slug`                                    |
| `RegisterUser`                           | `POST /api/auth/register`                                    |
| `LoginUser`, `LogoutUser`                | `POST /api/auth/login`, `POST /api/auth/logout`              |
| `UpdateProfile`, `UploadAvatar`          | `PATCH /api/users/me`, `POST /api/users/me/avatar`           |
| `RequestPasswordReset`, `ChangePassword` | `POST /api/auth/forgot-password`, `PATCH /api/auth/password` |
| `ToggleWishlist`                         | `PUT /api/users/me/wishlist`                                 |
| Addresses                                | `GET/POST/PATCH/DELETE /api/users/me/addresses`              |
| `ApplyCoupon`                            | `POST /api/cart/coupon`                                      |
| `AddBundleToCart`                        | `POST /api/cart/bundles`                                     |
| `PlaceOrder`, `CancelOrder`              | `POST /api/orders`, `POST /api/orders/:id/cancel`            |
| Order history, carrier updates           | `GET /api/orders`, `GET /api/orders/:id`                     |
| Reviews                                  | `GET/POST /api/products/:id/reviews`                         |
| Contact and newsletter                   | `POST /api/contact`, `POST /api/newsletter`                  |

## Preserve the discount contract

Have the server validate product eligibility, stock and current prices and calculate final totals. Preserve these rules when adding coupons:

1. A bundle has 2–5 unique eligible products and its own tier discount.
2. A coupon excludes **all bundles**.
3. A coupon excludes **every already discounted individual product**.
4. Coupon minimum spend and percentage use only full-price individual items.
5. Delivery remains separate.

Send cart identities and quantities; the backend should return authoritative prices and order totals. Do not treat a browser-supplied total as payment authorization.

When you add authenticated sessions, replace sample account hydration with an authenticated-user request and move persistent account/order data to the server. The local sample data and policy drafts are isolated so they can be removed independently.
