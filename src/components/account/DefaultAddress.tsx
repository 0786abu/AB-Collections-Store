import Link from 'next/link';
import { LuMapPin } from 'react-icons/lu';
import type { Address } from '@/types';
import Button from '../ui/Button';
export default function DefaultAddress({ address }: { address?: Address }) {
  return (
    <section className="soft-panel p-5">
      <div className="flex justify-between items-center">
        <h3 className="text-base!">Default address</h3>
        <Link href="/account/addresses" className="text-link text-[9px]!">
          Manage
        </Link>
      </div>
      {address ? (
        <div className="flex gap-3 mt-4">
          <LuMapPin size={20} className="gold-text" />
          <div className="text-[11px]">
            <span className="pill tinted text-[9px]!">{address.label} · Default</span>
            <b className="block mt-2">{address.name}</b>
            <p className="muted mt-1">
              {address.street}
              <br />
              {address.city}, {address.province}
              <br />
              {address.phone}
            </p>
          </div>
        </div>
      ) : (
        <Button href="/account/addresses" className="mt-4" size="small">
          Add an address
        </Button>
      )}
    </section>
  );
}
