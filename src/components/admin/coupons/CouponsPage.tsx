'use client';
import { useMemo, useState } from 'react';
import { LuPlus, LuTicket, LuUsers, LuCoins } from 'react-icons/lu';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { SaveCoupon, DeleteCoupon, GetCoupons } from '@/redux/admin/actions/couponActions';
import { couponStatus } from '../lib/utils';
import type { AdminCoupon } from '../lib/types';
import PageHeader from '../ui/PageHeader';
import Button from '../ui/Button';
import StatCard from '../ui/StatCard';
import Tabs from '../ui/Tabs';
import { Field } from '../ui/Fields';
import Modal from '../ui/Modal';
import EmptyState from '../ui/EmptyState';
import CouponCard from './CouponCard';
import CouponEditor from './CouponEditor';
const tabs = ['All coupons', 'Active', 'Paused', 'Expired'] as const;
export default function CouponsPage() {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const [selected, setSelected] = useState(state.coupons[0]?.id ?? 'new');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<(typeof tabs)[number]>('All coupons');
  const [remove, setRemove] = useState('');
  const blank = useMemo<AdminCoupon>(
    () => ({
      id: '',
      code: '',
      percent: 10,
      minimumEligible: 0,
      expiresAt: '',
      active: true,
      usageLimit: 100,
      perCustomer: 1,
      used: 0,
    }),
    [],
  );
  const coupon = state.coupons.find((c) => c.id === selected) ?? blank;
  const rows = state.coupons.filter(
    (c) =>
      (tab === 'All coupons' || couponStatus(c) === tab) &&
      c.code.toLowerCase().includes(query.toLowerCase()),
  );
  async function handleDelete() {
    if (await dispatch(DeleteCoupon(remove))) {
      if (selected === remove) setSelected('new');
      setRemove('');
    }
  }
  return (
    <>
      <PageHeader
        title="Thoughtful offers. Clear rules."
        subtitle="Reward the right purchases without stacking discounts."
        section="Coupons"
        actions={
          <Button variant="gold" onClick={() => setSelected('new')}>
            <LuPlus size={16} />
            Create coupon
          </Button>
        }
      />
      {state.error && (
        <div role="alert">
          {state.error}
          <Button onClick={() => void dispatch(GetCoupons())}>Reload coupons</Button>
        </div>
      )}
      {state.pending.coupons && <p role="status">Loading coupons…</p>}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Active coupons"
          value={state.coupons.filter((c) => couponStatus(c) === 'Active').length}
          icon={LuTicket}
        />
        <StatCard
          label="Redemptions"
          value={state.coupons.reduce((sum, c) => sum + c.used, 0)}
          icon={LuUsers}
        />
        <StatCard label="Total coupons" value={state.coupons.length} icon={LuCoins} />
      </div>
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Field
            aria-label="Search coupons"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search coupons by code..."
          />
          <Tabs items={tabs} value={tab} onChange={setTab} />
          {rows.map((c) => (
            <CouponCard
              key={c.id}
              coupon={c}
              disabled={state.pending.coupon}
              onEdit={() => setSelected(c.id)}
              onToggle={(active) => dispatch(SaveCoupon({ ...c, active }))}
              onDelete={() => setRemove(c.id)}
            />
          ))}
          {!rows.length && <EmptyState />}
        </div>
        <CouponEditor key={selected} coupon={coupon} onSaved={setSelected} />
      </div>
      <Modal open={!!remove} onClose={() => setRemove('')} title="Remove coupon?">
        <p className="text-[12px] leading-6 text-[#97876e]">
          This code will be removed from new purchases. Past order savings will remain unchanged.
        </p>
        <Button variant="gold" loading={state.pending.coupon} onClick={handleDelete}>
          Remove coupon
        </Button>
      </Modal>
    </>
  );
}
