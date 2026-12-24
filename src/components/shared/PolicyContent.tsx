import Breadcrumbs from '../ui/Breadcrumbs';
import Button from '../ui/Button';
export default function PolicyContent({ type }: { type: 'privacy' | 'terms' }) {
  const privacy = type === 'privacy';
  return (
    <div className="site-container">
      <Breadcrumbs items={[{ label: privacy ? 'Privacy policy' : 'Terms of service' }]} />
      <article className="max-w-[800px] mx-auto mt-7 soft-panel p-7 sm:p-10">
        <span className="eyebrow">AB Collections</span>
        <h1 className="text-[38px]!">
          {privacy ? 'Your details. Thoughtfully handled.' : 'A clear way to shop.'}
        </h1>
        <p className="muted text-sm">
          This document describes the current local storefront. Replace it with your approved store
          policy when connecting the live business.
        </p>
        <div className="space-y-6 mt-7 text-sm muted">
          {privacy ? (
            <>
              <section>
                <h3 className="text-lg! text-ink!">What is stored</h3>
                <p>
                  Your bag, bundle selection, account details, saved addresses, locally submitted
                  orders and reviews are kept in your browser. Contact forms and newsletter
                  interests are also recorded locally. Your wishlist is stored in your signed-in
                  account. Passwords are not saved in browser storage.
                </p>
              </section>
              <section>
                <h3 className="text-lg! text-ink!">Control your details</h3>
                <p>
                  You can edit your profile and remove saved addresses and wishlist items from the
                  account pages. Clearing browser data does not delete your account wishlist. This
                  frontend currently sends no messages or payments to a store server.
                </p>
              </section>
              <section>
                <h3 className="text-lg! text-ink!">When the store is connected</h3>
                <p>
                  The final policy should identify the business contact, the purposes of collection,
                  retention periods, service providers and customer rights that apply to the live
                  operation.
                </p>
              </section>
            </>
          ) : (
            <>
              <section>
                <h3 className="text-lg! text-ink!">Prices and product details</h3>
                <p>
                  Prices are shown in Pakistani rupees. Product availability, delivery charges and
                  payment preferences are presented before an order is saved. This is a static
                  catalog and does not represent a live stock feed.
                </p>
              </section>
              <section>
                <h3 className="text-lg! text-ink!">Bundles and coupons</h3>
                <p>
                  A bundle contains 2–5 different eligible products. Two products save 5%, three
                  save 10%, four save 15% and five save 20%. Coupons only apply to full-price
                  products purchased individually. Bundles and already discounted products are
                  excluded from coupon savings.
                </p>
              </section>
              <section>
                <h3 className="text-lg! text-ink!">Orders and payment</h3>
                <p>
                  Orders are recorded on this device. No online payment is collected and no shipment
                  is created. A live store must connect order processing, payment, delivery, returns
                  and support policies before taking real orders.
                </p>
              </section>
            </>
          )}
        </div>
        <div className="mt-8">
          <Button href="/contact">Get in touch</Button>
        </div>
      </article>
    </div>
  );
}
