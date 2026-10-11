'use client';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { LuBell } from 'react-icons/lu';
import { setNotifications } from '@/redux/slices/accountSlice';
export default function NotificationSettings() {
  const dispatch = useAppDispatch();
  const prefs = useAppSelector((s) => s.account.notifications);
  return (
    <section className="soft-panel p-5">
      <h3 className="text-lg! flex gap-3">
        <LuBell className="gold-text" size={21} />
        Notifications
      </h3>
      <p className="text-xs muted mt-2 mb-4">Choose what you’d like to hear about.</p>
      {(
        [
          {
            key: 'orders',
            title: 'Order updates',
            text: 'Updates about orders and deliveries',
          },
          {
            key: 'offers',
            title: 'Offers & promotions',
            text: 'New arrivals and special offers',
          },
        ] as const
      ).map((p) => (
        <label key={p.key} className="flex justify-between gap-3 items-center mt-3">
          <span>
            <b className="text-xs">{p.title}</b>
            <span className="block text-[10px] muted">{p.text}</span>
          </span>
          <input
            className="checkbox"
            type="checkbox"
            checked={prefs[p.key]}
            onChange={(e) => dispatch(setNotifications({ [p.key]: e.target.checked }))}
          />
        </label>
      ))}
    </section>
  );
}
