import { LuPackage, LuCheck, LuCircleX } from 'react-icons/lu';
import type { OrderStatus } from '@/types';
export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const delivered = status === 'Delivered',
    cancelled = status === 'Cancelled';
  return (
    <span className={`status ${delivered ? 'delivered' : cancelled ? 'cancelled' : ''}`}>
      {delivered ? (
        <LuCheck size={11} />
      ) : cancelled ? (
        <LuCircleX size={11} />
      ) : (
        <LuPackage size={11} />
      )}{' '}
      {status}
    </span>
  );
}
