'use client';
import Image from 'next/image';
import { LuPlus, LuX } from 'react-icons/lu';
import { products as demoProducts } from '@/data/products';
import type { Product } from '@/types';
import { money } from '@/lib/money';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { ToggleBundleItem } from '@/redux/actions/bundleActions';
import IconButton from '../ui/IconButton';
export default function BundleSlots({
  onAdd,
  products = demoProducts,
}: {
  onAdd: () => void;
  products?: Product[];
}) {
  const ids = useAppSelector((s) => s.bundle.selectedIds);
  const dispatch = useAppDispatch();
  return (
    <div className="soft-panel gold-panel bundle-slots">
      {Array.from({ length: 5 }, (_, i) => {
        const p = products.find((p) => p.id === ids[i]);
        return (
          <div key={i} className="bundle-slot">
            <span className="slot-number">{i + 1}</span>
            {p ? (
              <>
                <div className="absolute top-2 right-2 z-10">
                  <IconButton
                    label={`Remove ${p.name} from bundle`}
                    small
                    onClick={() => dispatch(ToggleBundleItem(p.id, p))}
                  >
                    <LuX size={15} />
                  </IconButton>
                </div>
                <Image
                  src={p.images[0]}
                  alt={p.name}
                  width={210}
                  height={185}
                  sizes="(max-width:767px) 120px, 210px"
                />
                <div className="p-2">
                  <span className="card-brand">{p.brand}</span>
                  <h3 className="text-xs! leading-snug! min-h-8">{p.shortName}</h3>
                  <b className="text-sm">{money(p.price)}</b>
                </div>
              </>
            ) : (
              <button
                className="w-full h-full flex flex-col items-center justify-center gap-3 pt-8 pb-6"
                onClick={onAdd}
                aria-label={`Add product to slot ${i + 1}`}
              >
                <span className="icon-button w-14! h-14! gold-text">
                  <LuPlus size={27} />
                </span>
                <span className="muted text-xs">Add product</span>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
