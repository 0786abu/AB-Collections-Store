import { LuArrowRight } from 'react-icons/lu';
import type { Order } from '@/types';
import OrderStatusBadge from './OrderStatusBadge';
import Button from '../ui/Button';
export default function NextDelivery({ order }: { order: Order }) {
  return (
    <section className="soft-panel gold-panel p-5">
      <h3 className="text-lg!">Your next delivery</h3>
      <div className="flex justify-between items-center gap-3 mt-4">
        <b className="text-xs">#{order.id}</b>
        <OrderStatusBadge status={order.status} />
      </div>
      <div className="flex gap-1 mt-5 mb-3">
        {['Placed', 'Confirmed', 'Packed', 'In transit', 'Delivered'].map((s, i) => (
          <div key={s} className="flex-1">
            <div
              className={`h-1 rounded-full mb-2 ${i <= ['Order placed', 'Confirmed', 'Packed', 'In transit', 'Delivered'].indexOf(order.status) ? 'bg-gold' : 'bg-stone-200'}`}
            />
            <span className="text-[7px] muted">{s}</span>
          </div>
        ))}
      </div>
      <Button href={`/account/orders/${order.id}`} variant="gold" className="w-full" size="small">
        Track order <LuArrowRight size={13} />
      </Button>
    </section>
  );
}
