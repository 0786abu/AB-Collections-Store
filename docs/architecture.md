# Architecture

## Component ownership

Route files in `src/app` compose page components. They do not contain shopping calculations or API calls. Homepage sections, product gallery/purchase/specs/reviews, cart rows, bundle selection/summary and content-page sections are independently reusable.

`ProductCard` supports regular, horizontal, bundle-selection and wishlist modes. `Button`, `IconButton`, `Quantity`, `Overlay`, `Breadcrumbs` and section headings provide one consistent control system. The overlay handles Escape, focus trapping, return focus and body-scroll locking.

The floating navbar, footer, newsletter form and mini-bag drawer live in `components/layout`. Photos are served from `public/images` through `next/image`. Component styles combine Tailwind layouts with explicit shared neumorphic tokens in `app/globals.css`.

## Redux shape

| Slice     | State owned                                                   |
| --------- | ------------------------------------------------------------- |
| `catalog` | Static products, filters, sort, loading and errors            |
| `cart`    | Individual product lines, grouped bundle lines and coupon     |
| `bundle`  | Up to five selected IDs, edited bundle ID and loading         |
| `auth`    | Local profile, sample profile and authentication-form loading |
| `account` | Addresses, orders, wishlist, reviews and notifications        |
| `ui`      | Hydration flag, menu/drawer visibility and comparison IDs     |

All slice files and action files use the requested `.tsx` extension. Actions follow this pattern:

```tsx
export const ExampleAction =
  (payload): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    dispatch(setLoading());
    try {
      const data = await staticRequest(payload);
      dispatch(setResult(data));
      toast.success('Saved');
      return true;
    } catch (error) {
      const message = errorMessage(error);
      dispatch(setError(message));
      toast.error(message);
      return false;
    } finally {
      dispatch(setLoading(false));
    }
  };
```

This example is a schematic explanation. The actual actions are fully typed and can be replaced with Axios requests without changing the page components.

## Cart data model

An individual line contains `kind: 'product'`, `productId` and `quantity`.

A bundle line contains `kind: 'bundle'`, `productIds`, `quantity`, `name` and a stable wrapper ID. The selected product IDs are unique. Editing replaces the same wrapper instead of ungrouping its products. Buying a bundle again retains its original group quantity.

`lib/pricing.ts` is the shared calculation module. Bundles receive their own tier discount. A full-price individual line is coupon eligible; every bundle and every sale individual line is excluded. Coupon minimum spend uses eligible items only, excluding delivery.

Checkout recalculates totals and captures the relevant catalog products, grouped lines, coupon amount, address and delivery charge in an order snapshot. Changing the current catalog later therefore does not change an existing order receipt.

## Persistence

`StoreProvider` creates one store per instance. It supplies identical initial state during server and client rendering. Browser data is read only in an effect, avoiding `window`/`localStorage` access during SSR.

`redux/persistence.tsx` validates restored cart lines, rejects corrupt JSON and stores versioned local data under `ab_collections_store_v1`. Bundle edit IDs are restored only when a matching bundle wrapper exists. Storage errors do not crash shopping UI.

Contact messages, newsletter interests and recovery requests have separate local keys. Passwords are never stored. Comparison and open overlays are transient UI state.

## Editing the catalog

Update `src/data/products.json`. Keep every product ID and slug unique, and keep exactly five image paths per product. Place its assets in `public/images/products/<product-id>/1.webp` through `5.webp`. Set `originalPrice` above `price` to make an item a sale item; omit it for full-price items. `bundleEligible` controls builder selection.

Run `npm run check-assets` after changing image files and `npm test` after changing pricing or shopping actions.
