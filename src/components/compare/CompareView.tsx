'use client';
import Image from 'next/image';
import { LuShoppingBag, LuX, LuArrowRight } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { toggleCompare, clearCompare } from '@/redux/slices/uiSlice';
import { AddToCart } from '@/redux/actions/cartActions';
import { products } from '@/data/products';
import { money } from '@/lib/money';
import Button from '../ui/Button';
import Breadcrumbs from '../ui/Breadcrumbs';
import EmptyState from '../ui/EmptyState';
export default function CompareView() {
  const dispatch = useAppDispatch();
  const ids = useAppSelector((s) => s.ui.compareIds);
  const selected = products.filter((p) => ids.includes(p.id));
  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Compare' }]} />
      <div className="page-heading flex justify-between items-end">
        <div>
          <span className="eyebrow">The details that matter</span>
          <h1>Find your better fit.</h1>
          <p>Compare up to three accessories.</p>
        </div>
        {selected.length > 0 && (
          <Button size="small" onClick={() => dispatch(clearCompare())}>
            Clear comparison
          </Button>
        )}
      </div>
      {selected.length ? (
        <div className="overflow-auto soft-panel p-4">
          <table className="w-full text-xs border-collapse min-w-[650px]">
            <thead>
              <tr>
                <th className="w-[170px] text-left p-4">Your essentials</th>
                {selected.map((p) => (
                  <th key={p.id} className="p-4 font-normal text-left w-[28%]">
                    <div className="relative">
                      <Image
                        src={p.images[0]}
                        alt={p.name}
                        width={250}
                        height={210}
                        className="rounded-xl w-full aspect-square object-cover"
                      />
                      <button
                        className="icon-button small absolute! right-2 top-2"
                        onClick={() => dispatch(toggleCompare(p.id))}
                        aria-label={`Remove ${p.name} from comparison`}
                      >
                        <LuX size={16} />
                      </button>
                    </div>
                    <h3 className="text-base! mt-4">{p.name}</h3>
                    <b className="gold-text text-lg block mt-2">{money(p.price)}</b>
                    <Button
                      variant="gold"
                      size="small"
                      className="w-full mt-3"
                      onClick={() => dispatch(AddToCart(p.id))}
                    >
                      <LuShoppingBag size={15} />
                      Add to bag
                    </Button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {['Brand', 'Category', 'Condition', 'Connector / details', 'Bundle eligible'].map(
                (label, i) => (
                  <tr key={label} className="border-t border-stone-200">
                    <th className="text-left p-4 font-semibold">{label}</th>
                    {selected.map((p) => (
                      <td className="p-4 muted" key={p.id}>
                        {
                          [
                            p.brand,
                            p.category,
                            p.condition,
                            p.tags.join(' · '),
                            p.bundleEligible ? 'Yes' : 'No',
                          ][i]
                        }
                      </td>
                    ))}
                  </tr>
                ),
              )}
              <tr className="border-t border-stone-200">
                <th className="p-4" />
                <td className="p-4" colSpan={selected.length}>
                  <Button href="/shop" size="small">
                    Find another essential <LuArrowRight size={14} />
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="A closer look helps."
          message="Open a product and choose Compare to add it here."
        />
      )}
    </div>
  );
}
