'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAdminDispatch } from '@/redux/admin/hooks';
import { GetProducts, SavePartner } from '@/redux/admin/actions/productActions';
import ProductPicker from '../../ui/ProductPicker';
import { Toggle } from '../../ui/Fields';
import { LuArrowUpRight, LuLink, LuLayers } from 'react-icons/lu';
import type { AdminProduct, AdminState } from '../../lib/types';
import { money } from '../../lib/utils';
import Panel, { panelTitle } from '../../ui/Panel';
import Button from '../../ui/Button';
import ProductThumb from '../../ui/ProductThumb';
import { Badge, StatusBadge } from '../../ui/Badge';
import EmptyState from '../../ui/EmptyState';
import { getProductRecommendations } from './productDetailData';

export default function ProductDetailConnections({
  product: p,
  state,
}: {
  product: AdminProduct;
  state: AdminState;
}) {
  const dispatch = useAdminDispatch();
  const [partnerId, setPartnerId] = useState(p.partnerProduct || '');
  const [enabled, setEnabled] = useState(p.partnerEnabled ?? false);
  const [pick, setPick] = useState(false);
  useEffect(() => {
    setPartnerId(p.partnerProduct || '');
    setEnabled(p.partnerEnabled ?? false);
  }, [p.id, p.partnerProduct, p.partnerEnabled]);
  const partner = state.products.find((item) => item.id === partnerId);
  const valid =
    !enabled ||
    (p.publication === 'Published' &&
      p.bundleEligible &&
      p.stock > 0 &&
      partner &&
      partner.id !== p.id &&
      partner.publication === 'Published' &&
      partner.bundleEligible &&
      partner.stock > 0);

  function handleSavePairing() {
    void dispatch(SavePartner({ productId: p.id, partnerId, enabled }));
  }

  async function handleClearPairing() {
    if (await dispatch(SavePartner({ productId: p.id, partnerId: '', enabled: false }))) {
      setPartnerId('');
      setEnabled(false);
    }
  }

  const recommendations = getProductRecommendations(state, p.id);

  return (
    <div className="space-y-5">
      {state.error && (
        <div role="alert" className="text-red-700">
          {state.error}{' '}
          <Button small onClick={() => dispatch(GetProducts())}>
            Reload products
          </Button>
        </div>
      )}
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Panel>
          <div className="mb-4 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#f8f0df] text-[#ac8241]">
              <LuLink size={19} />
            </span>
            <div>
              <span className="text-[9px] uppercase tracking-[0.15em] text-[#ab956f]">
                Selected partner
              </span>
              <h3 className={panelTitle}>A thoughtful pairing.</h3>
            </div>
          </div>

          {partner ? (
            <>
              <Link
                href={`/admin/products/${partner.id}`}
                className="block rounded-[18px] border border-[#ebe2d2] bg-[#fbf8f2] p-4 hover:border-[#cfb47e]"
              >
                <ProductThumb
                  src={partner.images[0]}
                  name={partner.name}
                  className="h-40 w-full border-0"
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusBadge status={partner.publication} />
                  <Badge tone={enabled ? 'green' : 'gray'}>
                    {enabled ? 'Pairing enabled' : 'Pairing paused'}
                  </Badge>
                </div>

                <b className="mt-3 block text-[13px] leading-6 text-[#515347]">{partner.name}</b>
                <strong className="mt-1 block text-[14px] text-[#a67c37]">
                  {money(partner.price)}
                </strong>
              </Link>

              <p className="text-[10px] leading-5 text-[#9b9180]">
                The saved companion product for this item's pairing section.
              </p>
            </>
          ) : (
            <EmptyState
              title="No partner selected."
              text="Choose a companion accessory for this product."
            />
          )}

          <div className="mt-4 space-y-3">
            <Toggle
              label="Enable pairing"
              checked={enabled}
              onChange={setEnabled}
              disabled={state.pending.partner}
            />
            <div className="flex flex-wrap gap-2">
              <Button small disabled={state.pending.partner} onClick={() => setPick(true)}>
                {partner ? 'Change partner' : 'Choose partner'}
              </Button>
              <Button
                small
                variant="gold"
                loading={state.pending.partner}
                disabled={!valid || state.pending.products}
                onClick={handleSavePairing}
              >
                Save pairing
              </Button>
              <Button
                small
                variant="quiet"
                disabled={!p.partnerProduct || state.pending.partner}
                onClick={handleClearPairing}
              >
                Clear pairing
              </Button>
            </div>
            {enabled && !valid && (
              <p className="text-[11px] text-[#a0783e]">
                Choose two published, bundle eligible and in-stock products.
              </p>
            )}
            <Button
              href={`/admin/partners?product=${encodeURIComponent(p.id)}`}
              small
              className="w-full"
            >
              Manage partner
              <LuArrowUpRight size={13} />
            </Button>
          </div>
          <ProductPicker
            open={pick}
            onClose={() => setPick(false)}
            onSelect={setPartnerId}
            selected={partnerId ? [partnerId] : []}
            excluded={[p.id]}
            bundle
            title="Choose a partner product"
          />
        </Panel>

        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <LuLayers size={20} className="text-[#b08c50]" />
              <h3 className={panelTitle}>Related products</h3>
            </div>
            <Badge tone="gray">Automatic matching</Badge>
          </div>

          {recommendations.items.length ? (
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              {recommendations.items.map((item, i) => (
                <Link
                  key={item.id}
                  href={`/admin/products/${item.id}`}
                  className="min-w-0 rounded-[16px] border border-[#eee6d8] p-3 transition-colors hover:border-[#cdb17a]"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[9px] text-[#ad9670]">0{i + 1}</span>
                    <LuArrowUpRight size={13} className="text-[#b08c50]" />
                  </div>

                  <ProductThumb src={item.images[0]} name={item.name} className="h-24 w-full" />

                  <b className="mt-3 line-clamp-2 block text-[11px] leading-5">{item.name}</b>
                  <span className="mt-1 block text-[12px] text-[#a67c37]">{money(item.price)}</span>
                  <span className="mt-2 inline-flex">
                    <StatusBadge status={item.publication} />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No related products."
              text="No published products match this brand or category."
            />
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[10px] leading-5 text-[#9b9180]">
              Up to four products with the same brand or category.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
