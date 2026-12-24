'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { LuPlus, LuPencil } from 'react-icons/lu';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { GetProducts, SavePartner } from '@/redux/admin/actions/productActions';
import { availableStock, bundleTotal, money } from '../lib/utils';
import PageHeader from '../ui/PageHeader';
import Button from '../ui/Button';
import Panel, { panelTitle } from '../ui/Panel';
import { Select, Toggle } from '../ui/Fields';
import ProductThumb from '../ui/ProductThumb';
import ProductPicker from '../ui/ProductPicker';
import { Badge } from '../ui/Badge';
import EmptyState from '../ui/EmptyState';
import PairProductContent from './PairProductContent';

export default function PartnerProductsPage() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const query = useSearchParams();
  const router = useRouter();

  const initial = query.get('product') ?? state.products[0]?.id ?? '';

  const [mainId, setMainId] = useState(initial);
  const [partnerId, setPartnerId] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [pick, setPick] = useState(false);

  useEffect(() => {
    const value = query.get('product');

    if (value && state.products.some((product) => product.id === value)) {
      setMainId(value);
    }
  }, [query, state.products]);

  const savedPair = state.partners.find((pair) => pair.productId === mainId);
  useEffect(() => {
    setPartnerId(savedPair?.partnerId ?? '');
    setEnabled(savedPair?.enabled ?? false);
  }, [mainId, savedPair?.partnerId, savedPair?.enabled]);

  function changeMainProduct(id: string) {
    setMainId(id);
    router.replace('/admin/partners?product=' + encodeURIComponent(id), { scroll: false });
  }
  function handleSavePairing() {
    void dispatch(SavePartner({ productId: mainId, partnerId, enabled }));
  }
  const main = state.products.find((product) => product.id === mainId);

  const partner = state.products.find((product) => product.id === partnerId);

  const items = main && partner ? [main, partner] : [];
  const totals = bundleTotal(items);

  const valid =
    items.length === 2 &&
    mainId !== partnerId &&
    items.every(
      (product) =>
        product.publication === 'Published' &&
        product.bundleEligible &&
        availableStock(state, product) > 0,
    );

  return (
    <>
      {state.error && (
        <div role="alert" className="mb-4 text-red-700">
          {state.error}{' '}
          <Button small onClick={() => dispatch(GetProducts())}>
            Reload products
          </Button>
        </div>
      )}
      {state.pending.products && <p role="status">Loading products…</p>}
      <PageHeader
        title="Better, together."
        subtitle="Choose the perfect partner for each essential."
        section="Partner products"
        actions={
          <Button
            variant="gold"
            disabled={!main || state.pending.products || (enabled && !valid)}
            loading={state.pending.partner}
            onClick={handleSavePairing}
          >
            Save pairing
          </Button>
        }
      />

      <Panel className="p-3! sm:p-5!">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className={panelTitle}>Complete your setup</h2>

          <Toggle
            label="Enabled"
            checked={enabled}
            onChange={setEnabled}
            disabled={state.pending.partner}
          />
        </div>

        <div className="grid min-w-0 items-stretch gap-4 md:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,.75fr)]">
          {/* Main product */}
          <div className="@container min-w-0 rounded-[18px] border border-[#ede7dc] bg-white p-4 shadow-[0_3px_12px_#8b714e05]">
            <div className="min-h-[70px]">
              <Select
                label="Main product"
                value={mainId}
                onChange={(event) => changeMainProduct(event.target.value)}
              >
                {state.products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </Select>
            </div>

            {main ? (
              <PairProductContent product={main} stock={availableStock(state, main)} />
            ) : (
              <EmptyState
                title="Choose a main product."
                text="Select an item from your collection."
              />
            )}
          </div>

          {/* Partner product */}
          <div className="@container min-w-0 rounded-[18px] border border-[#cfac70] bg-white p-4 shadow-[0_3px_12px_#a9843f08]">
            <div className="flex min-h-[70px] flex-wrap items-center justify-between gap-2">
              <div>
                <b className="text-[13px]">Partner product</b>

                <p className="text-[10px] text-[#a59478]">One complementary essential.</p>
              </div>

              <Button
                small
                variant="quiet"
                disabled={!partnerId || state.pending.partner}
                onClick={() => {
                  setPartnerId('');
                  setEnabled(false);
                }}
              >
                Clear
              </Button>
              <Button small disabled={!main || state.pending.partner} onClick={() => setPick(true)}>
                <LuPlus size={13} />
                {partner ? 'Change' : 'Choose'}
              </Button>
            </div>

            {partner ? (
              <PairProductContent product={partner} stock={availableStock(state, partner)} />
            ) : (
              <EmptyState
                title="Choose a complementary product."
                text="Select a compatible accessory for this setup."
              />
            )}
          </div>

          {/* Pair preview */}
          <div className="min-w-0 rounded-[18px] border border-[#eee4d3] bg-gradient-to-br from-[#fdf9f1] to-[#f7f0e3] p-5 md:col-span-2 2xl:col-span-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px]! font-bold!">Pair preview</h3>

              <Badge>{items.length} items</Badge>
            </div>

            <div className="grid min-w-0 gap-5 md:grid-cols-2 2xl:grid-cols-1">
              <div className="mt-6 space-y-4 text-[11px]">
                <div className="flex flex-wrap justify-between gap-2">
                  <span>Products ({items.length} items)</span>
                  <b>{money(totals.subtotal)}</b>
                </div>

                <div className="flex flex-wrap justify-between gap-2">
                  <span>Saving ({totals.percent}%)</span>
                  <b className="text-[#358047]">−{money(totals.savings)}</b>
                </div>
              </div>

              <div className="mt-5 min-w-0 border-t border-[#e8dcc8] pt-5 md:border-l md:border-t-0 md:pl-5 2xl:border-l-0 2xl:border-t 2xl:pl-0">
                <b className="text-[13px]">Bundle total</b>

                <strong className="mt-2 block break-words text-[28px] font-bold leading-tight text-[#a27935]">
                  {items.length ? money(totals.total) : '—'}
                </strong>
              </div>
            </div>

            <p className="rounded-xl bg-[#f4ebd9] p-3 text-[10px] leading-5 text-[#95784b]">
              Uses your bundle savings tiers. Check device and connector compatibility before
              saving.
            </p>
          </div>
        </div>

        {enabled && !valid && (
          <p className="text-[11px] text-[#a0783e]">
            Select two different published, eligible and in-stock products to enable this pair.
          </p>
        )}
      </Panel>

      {/* Saved pairings */}
      <Panel className="mt-5 min-w-0 p-3! sm:p-5!">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={panelTitle}>Saved pairings</h2>

          <Badge tone="gray">{state.partners.length} pairings</Badge>
        </div>

        <div className="mt-4 space-y-3">
          {state.partners.map((pair) => {
            const product = state.products.find((item) => item.id === pair.productId);

            const companion = state.products.find((item) => item.id === pair.partnerId);

            return (
              <div
                key={pair.productId}
                className="@container min-w-0 rounded-[18px] border border-[#ede6d9] bg-white p-3 shadow-[0_3px_12px_#8b714e06] sm:p-4"
              >
                <div className="grid min-w-0 items-center gap-3 @[760px]:grid-cols-[minmax(0,1fr)_auto]">
                  {/* Products */}
                  <div className="grid min-w-0 items-center gap-2 @[480px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @[480px]:gap-3">
                    {/* Main product */}
                    <div className="flex min-w-0 items-center gap-3">
                      <ProductThumb
                        src={product?.images[0]}
                        name={product?.name}
                        className="size-12! rounded-[12px]"
                      />

                      <div className="min-w-0 flex-1">
                        <span className="block text-[9px] uppercase tracking-[0.08em] text-[#a59478]">
                          Main product
                        </span>

                        <p className="break-words text-[12px] font-medium leading-5 text-[#4c4f44]">
                          {product?.name || 'Product unavailable'}
                        </p>
                      </div>
                    </div>

                    {/* Connector */}
                    <span className="ml-3 grid size-6 place-items-center rounded-full border border-[#eee4d0] bg-[#faf6ed] text-[#a78651] @[480px]:ml-0">
                      <LuPlus size={12} />
                    </span>

                    {/* Partner product */}
                    <div className="flex min-w-0 items-center gap-3">
                      <ProductThumb
                        src={companion?.images[0]}
                        name={companion?.name}
                        className="size-12! rounded-[12px]"
                      />

                      <div className="min-w-0 flex-1">
                        <span className="block text-[9px] uppercase tracking-[0.08em] text-[#a59478]">
                          Partner product
                        </span>

                        <p className="break-words text-[12px] font-medium leading-5 text-[#4c4f44]">
                          {companion?.name || 'No partner'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-[#eee7dc] pt-3 @[760px]:flex-nowrap @[760px]:justify-end @[760px]:border-t-0 @[760px]:pl-3 @[760px]:pt-0">
                    <Toggle
                      label={pair.enabled ? 'Enabled' : 'Disabled'}
                      checked={pair.enabled}
                      disabled={state.pending.partner}
                      onChange={(value) =>
                        dispatch(
                          SavePartner({
                            ...pair,
                            enabled: value,
                          }),
                        )
                      }
                    />

                    <Button
                      small
                      onClick={() => changeMainProduct(pair.productId)}
                      aria-label={`Edit pairing for ${product?.name || 'this product'}`}
                    >
                      <LuPencil size={13} />
                      Edit
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}

          {!state.partners.length && (
            <EmptyState
              title="No saved pairings yet."
              text="Choose two products and save your first pairing."
            />
          )}
        </div>
      </Panel>

      <ProductPicker
        open={pick}
        onClose={() => setPick(false)}
        onSelect={setPartnerId}
        selected={[partnerId]}
        excluded={[mainId]}
        bundle
        title="Choose a partner product"
      />
    </>
  );
}
