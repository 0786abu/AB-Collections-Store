# Reference image → page mapping

The uploaded RAR contained 18 PNG design references. Their original names determine the implemented pages below. WebP copies are included in `reference-images/`; `reference-manifest.json` records their filenames.

The standalone **Navbar.png** reference takes precedence over the older two-row headers visible on other images. Every page uses that rounded floating navbar, with an AB Collections logo on the left, Home/Shop/About/Contact in the center and cart/heart/user on the right. Mobile navigation collapses into a drawer.

| Original image filename                           | Implemented route / screen | Main component                                                         |
| ------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------- |
| `Home Page.png`                                   | `/`                        | `components/home/*Section.tsx`                                         |
| `products page.png`                               | `/shop`                    | `ShopView.tsx`, `ShopToolbar.tsx`                                      |
| `product detail page - Desktop screen.png`        | `/product/[slug]`, desktop | `ProductGallery.tsx`, `ProductPurchase.tsx`                            |
| `product detail page - Tablet Screen.png`         | Same product route, tablet | Responsive product sections                                            |
| `product detail page - Mobile screen.png`         | Same product route, mobile | Stacked gallery and purchase sections                                  |
| `Bundle Page.png`                                 | `/build-a-bundle`          | `BundleBuilder.tsx`, `BundleSlots.tsx`, `BundleSummary.tsx`            |
| `Cart page - Desktop Screen.png`                  | `/cart`, desktop           | `CartView.tsx`, `BundleCartItem.tsx`, `OrderSummary.tsx`               |
| `cart page - Tablet screen.png`                   | `/cart`, tablet            | Stacked summary under bag items                                        |
| `Cart page - mobile screen.png`                   | `/cart`, mobile            | Compact grouped items and bottom checkout bar                          |
| `Whishlist page.png`                              | `/wishlist`                | `WishlistView.tsx`                                                     |
| `user dashboard main page.png`                    | `/account`                 | `DashboardOverview.tsx`                                                |
| `user dashboard - my addresses page.png`          | `/account/addresses`       | `AddressesView.tsx`, `AddressForm.tsx`                                 |
| `user dashboard - my orders page.png`             | `/account/orders`          | `OrdersView.tsx`, `OrderCard.tsx`                                      |
| `user dashboard - Order detail with shipment.png` | `/account/orders/[id]`     | `OrderDetailView.tsx`, `ShipmentTimeline.tsx`                          |
| `user dashboard - My Profile page.png`            | `/account/profile`         | `ProfileView.tsx`                                                      |
| `About page.png`                                  | `/about`                   | `AboutHero.tsx`, `OurPurpose.tsx`, `OurRange.tsx`, `OurPrinciples.tsx` |
| `Contact Page.png`                                | `/contact`                 | `ContactIntro.tsx`, `ContactForm.tsx`, `ContactFaq.tsx`                |
| `Navbar.png`                                      | All routes                 | `Navbar.tsx`, `Brand.tsx`                                              |

## Shared visual tokens

| Token               | Value / use                                                        |
| ------------------- | ------------------------------------------------------------------ |
| Page background     | `#FFFFFF`                                                          |
| Brand gold          | `#B38B4D`                                                          |
| Readable gold text  | `#956729`                                                          |
| Graphite text       | `#171A20`                                                          |
| Pearl surface       | `#F7F5F1`                                                          |
| Fine borders        | `#ECE9E3`                                                          |
| Typeface            | Manrope variable                                                   |
| Floating navigation | Frosted translucent surface, fine gold border, rounded capsule     |
| Product cards       | Sculpted photo well, gold ribbon, raised wishlist and bag controls |
| Form fields         | Inset soft shadows with bright edges                               |
| Bundle wrapper      | Gold border, included product rows and one group quantity          |

## Responsive decisions

- Desktop: four-card Shop grid, top-bar filters, two-column product details and cart summary on the right.
- Tablet: Filters drawer button beside Sort by; three-card Shop grid; cart summary below its items.
- Mobile: Filters + Sort by only in the Shop control bar, two product cards per row, gallery thumbnails below the main photo, fully stacked product and account sections.
- The bundle builder retains all five slots in a horizontally scrollable row on narrow screens.
- The account sidebar becomes an accessible horizontal account navigation row.
- The cart adds a compact bottom checkout control on mobile.

Extra functional routes—checkout, comparison, authentication forms, help and policy drafts—continue the same visual system.
