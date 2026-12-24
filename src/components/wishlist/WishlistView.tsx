'use client';
import { useEffect, useRef, useState } from 'react';
import {
  LuHeart,
  LuShoppingBag,
  LuArrowRight,
  LuChevronLeft,
  LuChevronRight,
} from 'react-icons/lu';
import type { WishlistCategory, WishlistSort } from '@/types';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { AddToCart } from '@/redux/actions/cartActions';
import { GetWishlist } from '@/redux/actions/wishlistActions';
import { setCartDrawer } from '@/redux/slices/uiSlice';
import Breadcrumbs from '../ui/Breadcrumbs';
import Button from '../ui/Button';
import ProductCard from '../shared/ProductCard';
import BundleBanner from '../shared/BundleBanner';
import EmptyState from '../ui/EmptyState';

export default function WishlistView() {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.wishlist);
  const auth = useAppSelector((s) => s.auth);
  const owner = useRef(auth.user?.email);
  owner.current = auth.user?.email;
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    if (auth.authenticated) void dispatch(GetWishlist());
  }, [auth.authenticated, auth.user?.email, dispatch]);
  useEffect(() => {
    setSelected((items) =>
      items.filter((id) => state.products.some((product) => product.id === id)),
    );
  }, [state.products]);
  useEffect(() => {
    owner.current = auth.user?.email;
    return () => {
      owner.current = undefined;
    };
  }, [auth.user?.email]);
  function handleCategory(category: WishlistCategory) {
    setSelected([]);
    void dispatch(GetWishlist(1, category, state.sort));
  }
  function handleSort(sort: WishlistSort) {
    setSelected([]);
    void dispatch(GetWishlist(1, state.category, sort));
  }
  function handlePage(page: number) {
    setSelected([]);
    void dispatch(GetWishlist(page, state.category, state.sort));
  }
  async function handleAddToCart() {
    if (adding) return;
    setAdding(true);
    const email = owner.current;
    const targets = state.products.filter(
      (product) => product.stock > 0 && (!selecting || selected.includes(product.id)),
    );
    try {
      let any = false;
      for (const product of targets) {
        if (owner.current !== email) break;
        if (await dispatch(AddToCart(product.id))) any = true;
      }
      if (any && owner.current === email) dispatch(setCartDrawer(true));
    } finally {
      setAdding(false);
    }
  }
  if (!auth.checked)
    return <div className="site-container py-20 text-center muted">Opening your favourites…</div>;
  if (!auth.authenticated)
    return (
      <div className="site-container py-20 text-center">
        <p className="mb-4 muted">Sign in to view your wishlist.</p>
        <Button href="/login?next=/wishlist">Sign in</Button>
      </div>
    );
  const loading = state.loading || (!state.loaded && !state.error);
  return (
    <div className="site-container">
      <Breadcrumbs items={[{ label: 'Wishlist' }]} />
      <div className="page-heading flex flex-col sm:flex-row justify-between items-start sm:items-end gap-5">
        <div>
          <span className="eyebrow">Saved for later</span>
          <h1 className="flex items-center gap-4">
            Your wishlist. <LuHeart className="gold-text" size={40} />
          </h1>
          <p>Keep your favourites close. Add them when you’re ready.</p>
          <small className="muted text-xs block mt-2">{state.totalSaved} saved products</small>
        </div>
        {state.products.length > 0 && (
          <div className="text-right">
            <Button
              variant="gold"
              onClick={handleAddToCart}
              disabled={
                adding ||
                loading ||
                !state.products.some(
                  (product) => product.stock > 0 && (!selecting || selected.includes(product.id)),
                )
              }
            >
              <LuShoppingBag size={20} />
              {adding ? 'Adding…' : selecting ? 'Add selected to bag' : 'Add page to bag'}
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
      {state.error && (
        <div
          role="alert"
          className="soft-panel mb-5 flex flex-wrap items-center gap-3 p-4 text-sm text-red-700"
        >
          {state.error}
          <Button
            size="small"
            onClick={() => dispatch(GetWishlist(state.page, state.category, state.sort))}
          >
            Try again
          </Button>
        </div>
      )}
      {(state.totalSaved > 0 || loading) && (
        <div className="filter-bar flex-wrap justify-between mb-5">
          <div className="flex gap-2 overflow-auto">
            {(
              [
                { value: 'all', label: 'All saved' },
                { value: 'charging', label: 'Charging' },
                { value: 'protection', label: 'Protection' },
                { value: 'power-banks', label: 'Power banks' },
              ] as const
            ).map((tab) => (
              <button
                type="button"
                key={tab.value}
                disabled={loading}
                className={`pill ${state.category === tab.value ? 'selected' : ''}`}
                onClick={() => handleCategory(tab.value)}
              >
                {tab.label}
                {tab.value === 'all' ? ` (${state.totalSaved})` : ''}
              </button>
            ))}
          </div>
          <div className="flex gap-4 items-center">
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                className="checkbox"
                checked={selecting}
                onChange={(event) => {
                  setSelecting(event.target.checked);
                  setSelected([]);
                }}
              />
              Select items
            </label>
            <select
              className="field text-[11px]! min-h-9! w-[170px]!"
              aria-label="Sort saved products"
              value={state.sort}
              disabled={loading}
              onChange={(event) => handleSort(event.target.value as WishlistSort)}
            >
              <option value="recent">Sort: Recently saved</option>
              <option value="price">Price: low to high</option>
            </select>
          </div>
        </div>
      )}
      {loading ? (
        <div
          className="product-grid md:grid-cols-3 grid-cols-2 lg:grid-cols-4!"
          role="status"
          aria-label="Loading wishlist"
        >
          {Array.from({ length: 12 }, (_, index) => (
            <div key={index} className="soft-panel p-4 motion-safe:animate-pulse">
              <div className="aspect-square rounded-2xl bg-[#f1ece4]" />
              <div className="mt-4 h-4 rounded bg-[#f1ece4]" />
              <div className="mt-3 h-4 w-2/3 rounded bg-[#f1ece4]" />
            </div>
          ))}
        </div>
      ) : state.products.length ? (
        <div className="product-grid md:grid-cols-3 grid-cols-2 lg:grid-cols-4!">
          {state.products.map((product) => (
            <ProductCard
              key={product.id}
              product={{ ...product, description: '' }}
              mode="wishlist"
              selecting={selecting}
              selected={selected.includes(product.id)}
              onSelect={() =>
                setSelected((items) =>
                  items.includes(product.id)
                    ? items.filter((id) => id !== product.id)
                    : [...items, product.id],
                )
              }
            />
          ))}
        </div>
      ) : (
        !state.error &&
        (state.totalSaved ? (
          <p className="soft-panel p-10 text-center muted">No favourites in this category yet.</p>
        ) : (
          <EmptyState
            title="Keep your favourites close."
            message="Tap the heart on a product to save it here for later."
            icon={<LuHeart size={34} />}
          />
        ))
      )}
      {state.total > 0 && (
        <nav
          className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#eee5d7] pt-5"
          aria-label="Wishlist pages"
        >
          <span className="text-xs muted">
            Showing {(state.page - 1) * 12 + 1}–{Math.min(state.page * 12, state.total)} of{' '}
            {state.total}
          </span>
          <div className="flex items-center gap-3">
            <Button
              size="small"
              aria-label="Previous wishlist page"
              disabled={loading || state.page <= 1}
              onClick={() => handlePage(state.page - 1)}
            >
              <LuChevronLeft />
            </Button>
            <span className="text-xs muted">
              {state.page} / {state.pages}
            </span>
            <Button
              size="small"
              aria-label="Next wishlist page"
              disabled={loading || state.page >= state.pages}
              onClick={() => handlePage(state.page + 1)}
            >
              <LuChevronRight />
            </Button>
          </div>
        </nav>
      )}
      <div className="mt-9">
        <BundleBanner title="Your favourites." subtitle="A better bundle." tiers />
      </div>
    </div>
  );
}
