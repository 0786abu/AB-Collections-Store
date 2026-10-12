'use client';
import { useState } from 'react';
import { LuHeart, LuShoppingBag, LuArrowRight } from 'react-icons/lu';
import { products } from '@/data/products';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { AddToCart } from '@/redux/actions/cartActions';
import { setCartDrawer } from '@/redux/slices/uiSlice';
import Breadcrumbs from '../ui/Breadcrumbs';
import Button from '../ui/Button';
import ProductCard from '../shared/ProductCard';
import BundleBanner from '../shared/BundleBanner';
import EmptyState from '../ui/EmptyState';
export default function WishlistView() {
  const dispatch = useAppDispatch();
  const ids = useAppSelector((s) => s.account.wishlist);
  const ready = useAppSelector((s) => s.ui.hydrated);
  const [tab, setTab] = useState('All saved');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [sort, setSort] = useState('recent');
  const [adding, setAdding] = useState(false);
  const saved = ids
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is (typeof products)[number] => !!p);
  const shown = saved.filter((p) =>
    tab === 'All saved'
      ? true
      : tab === 'Charging'
        ? ['Chargers', 'Cables'].includes(p.category)
        : tab === 'Protection'
          ? ['Cases', 'Screen protection'].includes(p.category)
          : p.category === 'Power banks',
  );
  if (sort === 'price') shown.sort((a, b) => a.price - b.price);
  async function addAll() {
    setAdding(true);
    const targets = selecting ? saved.filter((p) => selected.includes(p.id)) : saved;
    let any = false;
    for (const p of targets) if (await dispatch(AddToCart(p.id))) any = true;
    if (any) dispatch(setCartDrawer(true));
    setAdding(false);
  }
  if (!ready)
    return <div className="container py-20 text-center muted">Opening your favourites…</div>;
  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Wishlist' }]} />
      <div className="page-heading flex flex-col sm:flex-row justify-between items-start sm:items-end gap-5">
        <div>
          <span className="eyebrow">Saved for later</span>
          <h1 className="flex items-center gap-4">
            Your wishlist. <LuHeart className="gold-text" size={40} />
          </h1>
          <p>Keep your favourites close. Add them when you’re ready.</p>
          <small className="muted text-xs block mt-2">{ids.length} saved products</small>
        </div>
        {ids.length > 0 && (
          <div className="text-right">
            <Button
              variant="gold"
              onClick={addAll}
              disabled={adding || (selecting && !selected.length)}
            >
              <LuShoppingBag size={20} />
              {selecting ? 'Add selected to bag' : 'Add all to bag'}
              <LuArrowRight />
            </Button>
            <div className="mt-3">
              <a href="/shop" className="text-link underline">
                Continue shopping <LuArrowRight size={13} />
              </a>
            </div>
          </div>
        )}
      </div>
      {ids.length === 0 ? (
        <EmptyState
          title="Keep your favourites close."
          message="Tap the heart on a product to save it here for later."
          icon={<LuHeart size={34} />}
        />
      ) : (
        <>
          <div className="filter-bar flex-wrap justify-between mb-5">
            <div className="flex gap-2 overflow-auto">
              {['All saved', 'Charging', 'Protection', 'Power banks'].map((t) => (
                <button
                  key={t}
                  className={`pill ${tab === t ? 'selected' : ''}`}
                  onClick={() => setTab(t)}
                >
                  {t}
                  {t === 'All saved' ? ` (${ids.length})` : ''}
                </button>
              ))}
            </div>
            <div className="flex gap-4 items-center">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={selecting}
                  onChange={(e) => {
                    setSelecting(e.target.checked);
                    setSelected([]);
                  }}
                />
                Select items
              </label>
              <select
                className="field text-[11px]! min-h-9! w-[170px]!"
                aria-label="Sort saved products"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="recent">Sort: Recently saved</option>
                <option value="price">Price: low to high</option>
              </select>
            </div>
          </div>
          <div className="product-grid md:grid-cols-3 grid-cols-2 lg:grid-cols-4!">
            {shown.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                mode="wishlist"
                selecting={selecting}
                selected={selected.includes(p.id)}
                onSelect={() =>
                  setSelected((s) =>
                    s.includes(p.id) ? s.filter((id) => id !== p.id) : [...s, p.id],
                  )
                }
              />
            ))}
          </div>
          {!shown.length && (
            <p className="soft-panel p-10 text-center muted">No favourites in this category yet.</p>
          )}
        </>
      )}
      <div className="mt-9">
        <BundleBanner title="Your favourites." subtitle="A better bundle." tiers />
      </div>
    </div>
  );
}
