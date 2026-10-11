'use client';
import { useId, useState } from 'react';
import { LuCheck, LuTruck, LuPackage, LuHouse, LuFileText, LuMapPin } from 'react-icons/lu';
import type { Order } from '@/types';
import Button from '../ui/Button';
import Overlay from '../ui/Overlay';
const icons = [LuPackage, LuFileText, LuPackage, LuTruck, LuHouse];
const ribbonPath =
  'M4 0 C36 25 30 70 27 96 S8 170 17 201 S36 265 26 302 S12 370 20 398 Q9 440 24 490';
export default function ShipmentTimeline({ order: o }: { order: Order }) {
  const [tracking, setTracking] = useState(false);
  const gradientId = useId();
  const current = ['Order placed', 'Confirmed', 'Packed', 'In transit', 'Delivered'].indexOf(
    o.status,
  );
  const cancelled = o.status === 'Cancelled';
  const progress = cancelled || current < 0 ? 0 : current === 4 ? 100 : 8 + current * 23;
  return (
    <section className="summary">
      <h3>Your order journey</h3>
      <p className="muted text-xs mt-1 mb-5">
        {cancelled ? 'This order has been cancelled.' : 'Updates on your shipment.'}
      </p>
      <div className="timeline">
        <svg
          className="timeline-ribbon"
          viewBox="0 0 40 490"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
              <stop stopColor="#946223" />
              <stop offset=".6" stopColor="#d6aa5a" />
              <stop offset="1" stopColor="#fae6bf" />
            </linearGradient>
          </defs>
          <path d={ribbonPath} stroke="#b4b6bc" strokeWidth="2" strokeDasharray="4 5" fill="none" />
          <path
            d={ribbonPath}
            stroke={`url(#${gradientId})`}
            strokeWidth="5"
            pathLength="100"
            strokeDasharray={`${progress} 100`}
            fill="none"
          />
        </svg>
        {o.milestones.map((m, i) => {
          const done = !cancelled && i <= current;
          const active = !cancelled && i === current;
          const Icon = icons[i];
          return (
            <div className="timeline-row" key={m.label}>
              <div className="text-[10px] leading-snug">
                <b className="font-semibold">
                  {m.date
                    ? new Date(m.date).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        timeZone: 'Asia/Karachi',
                      })
                    : '—'}
                </b>
                <span className="block muted text-[9px] mt-1">
                  {m.date
                    ? new Date(m.date).toLocaleTimeString('en-GB', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                        timeZone: 'Asia/Karachi',
                      })
                    : cancelled
                      ? 'Cancelled'
                      : 'Pending'}
                </span>
              </div>
              <span className={`timeline-node ${done ? 'done' : ''} ${active ? 'current' : ''}`}>
                {done ? (
                  active && m.label === 'In transit' ? (
                    <LuTruck size={20} />
                  ) : (
                    <LuCheck size={22} />
                  )
                ) : (
                  <span className="w-5 h-5 border-2 rounded-full" />
                )}
              </span>
              <div className={`timeline-card ${active ? 'current' : ''}`}>
                <div className="flex items-center gap-3">
                  <Icon size={25} className={active ? 'gold-text' : ''} />
                  <div>
                    <b className="text-xs">{m.label}</b>
                    <p className="muted text-[10px] mt-1">
                      {
                        [
                          'Your order has been received.',
                          'Your order details are confirmed.',
                          'Your items have been carefully packed.',
                          'Your order is on its way.',
                          'Your order reaches its destination.',
                        ][i]
                      }
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="soft-panel p-4 mt-3 text-center">
        <p className="text-[10px] mb-3">Tracking: {o.tracking}</p>
        <Button variant="gold" className="w-full" size="small" onClick={() => setTracking(true)}>
          <LuMapPin size={16} />
          Track shipment
        </Button>
      </div>
      <Overlay open={tracking} onClose={() => setTracking(false)} title="Shipment details">
        <div className="soft-panel gold-panel p-5">
          <p className="muted text-xs">Tracking reference</p>
          <b className="block text-lg gold-text mt-1">{o.tracking}</b>
          <p className="text-sm mt-4">
            <b>Current status:</b> {o.status}
          </p>
          <p className="muted text-xs mt-3">
            {o.isSample
              ? 'This is a sample shipment for the account design.'
              : 'The carrier tracking service will provide delivery updates once connected.'}
          </p>
        </div>
      </Overlay>
    </section>
  );
}
