'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import { LuHouse, LuBuilding2, LuPlus, LuPencil, LuTrash2 } from 'react-icons/lu';
import type { Address } from '@/types';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { DeleteAddress, MakeDefaultAddress } from '@/redux/actions/accountActions';
import AddressForm from './AddressForm';
import Button from '../ui/Button';
import Breadcrumbs from '../ui/Breadcrumbs';
import Overlay from '../ui/Overlay';
export default function AddressesView() {
  const dispatch = useAppDispatch();
  const addresses = useAppSelector((s) => s.account.addresses);
  const [editing, setEditing] = useState<Address | undefined>();
  const [form, setForm] = useState(true);
  const [remove, setRemove] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  function start(a?: Address) {
    setEditing(a);
    setForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth' }), 30);
  }
  return (
    <>
      <Breadcrumbs items={[{ label: 'Account', href: '/account' }, { label: 'Addresses' }]} />
      <div className="page-heading flex justify-between items-end gap-4">
        <div>
          <h1 className="text-[38px]!">Your addresses.</h1>
          <p>Keep your delivery details ready.</p>
          <span className="muted text-xs">{addresses.length} saved addresses</span>
        </div>
        <Button variant="gold" size="small" onClick={() => start()}>
          <LuPlus size={15} />
          Add new address
        </Button>
      </div>
      <div className="grid md:grid-cols-2 gap-4 mb-5">
        {addresses.map((a) => (
          <article
            className={`soft-panel p-5 ${a.isDefault ? 'gold-panel bg-[#faf7f0]!' : ''}`}
            key={a.id}
          >
            <div className="flex justify-between items-start gap-5">
              <div>
                <span className="flex items-center gap-2">
                  <span className="gold-text">
                    {a.label === 'Work' ? <LuBuilding2 size={21} /> : <LuHouse size={21} />}
                  </span>
                  {a.isDefault && <span className="pill tinted text-[9px]!">Default</span>}
                </span>
                <h3 className="text-lg! mt-2">{a.label}</h3>
                <b className="text-xs mt-3 block">{a.name}</b>
                <p className="muted text-xs leading-relaxed mt-1">
                  {a.street}
                  <br />
                  {a.city}, {a.province}
                  <br />
                  {a.phone}
                </p>
              </div>
              <div className="relative w-28 h-28 rounded-xl overflow-hidden shrink-0">
                <Image
                  src={
                    a.label === 'Work'
                      ? '/images/editorial/address-work.webp'
                      : '/images/editorial/address-home.webp'
                  }
                  alt={
                    a.label === 'Work'
                      ? 'Office building, illustrative image'
                      : 'House, illustrative image'
                  }
                  fill
                  sizes="112px"
                  className="object-cover"
                  quality={90}
                />
              </div>
            </div>
            <div className="flex items-center gap-5 mt-5">
              <button className="text-link text-xs!" onClick={() => start(a)}>
                <LuPencil size={14} />
                Edit
              </button>
              <button
                className="text-link text-xs! text-stone-500!"
                onClick={() => setRemove(a.id)}
                aria-label={`Delete ${a.label} address`}
              >
                <LuTrash2 size={14} />
              </button>
              {!a.isDefault && (
                <button
                  className="text-link text-[10px]! ml-auto underline"
                  onClick={() => dispatch(MakeDefaultAddress(a.id))}
                >
                  Make default
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      <div ref={formRef}>
        {form && (
          <AddressForm
            key={editing?.id ?? 'new'}
            address={editing}
            onSaved={() => {
              setEditing(undefined);
              setForm(false);
            }}
            onCancel={() => {
              setEditing(undefined);
              setForm(false);
            }}
          />
        )}
      </div>
      <Overlay title="Remove this address?" open={!!remove} onClose={() => setRemove(null)}>
        <p className="muted text-sm mb-6">
          You can add another delivery address whenever you need it.
        </p>
        <div className="flex justify-end gap-3">
          <Button onClick={() => setRemove(null)}>Keep address</Button>
          <Button
            variant="gold"
            onClick={() => {
              if (remove) dispatch(DeleteAddress(remove));
              setRemove(null);
            }}
          >
            Remove address
          </Button>
        </div>
      </Overlay>
    </>
  );
}
