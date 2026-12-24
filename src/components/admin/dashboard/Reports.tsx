'use client';
import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LuCalendarDays, LuWallet, LuShoppingBag, LuClock } from 'react-icons/lu';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { GetReport } from '@/redux/admin/actions/reportActions';
import Panel, { panelTitle } from '../ui/Panel';
import PageHeader from '../ui/PageHeader';
import StatCard from '../ui/StatCard';
import Button from '../ui/Button';
import { Field } from '../ui/Fields';
import { money } from '../lib/utils';

export default function Reports() {
  const dispatch = useAdminDispatch();
  const { data, loading, error } = useAdminSelector((s) => s.report);
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Karachi' });
  const [mode, setMode] = useState('Today');
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [range, setRange] = useState({ from: today, to: today });
  useEffect(() => {
    void dispatch(GetReport(range.from, range.to));
  }, [dispatch, range]);
  function select(option: string) {
    setMode(option);
    if (option === 'Specific date' || option === 'Date range') return;
    const start = new Date(today + 'T00:00:00Z');
    if (option === 'Weekly') start.setUTCDate(start.getUTCDate() - 6);
    if (option === 'Monthly') start.setUTCDate(1);
    const first = start.toISOString().slice(0, 10);
    setFrom(first);
    setTo(today);
    setRange({ from: first, to: today });
  }
  const dateLabel = range.from === range.to ? range.from : range.from + ' – ' + range.to;
  return (
    <>
      <PageHeader
        title="Sales reports"
        section="Reports"
        subtitle="Confirmed orders by order date, with their current payment status."
      />
      <div className="space-y-5">
        <Panel className="flex flex-wrap items-center justify-between gap-4 p-3!">
          <div className="flex flex-wrap gap-1">
            {['Today', 'Weekly', 'Monthly', 'Specific date', 'Date range'].map((option) => (
              <Button
                small
                key={option}
                aria-pressed={mode === option}
                variant={mode === option ? 'gold' : 'quiet'}
                onClick={() => select(option)}
              >
                {option}
              </Button>
            ))}
          </div>
          {mode === 'Specific date' || mode === 'Date range' ? (
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setRange({ from, to: mode === 'Specific date' ? from : to });
              }}
            >
              <Field
                label={mode === 'Specific date' ? 'Date' : 'From'}
                type="date"
                required
                max={today}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              {mode === 'Date range' && (
                <Field
                  label="To"
                  type="date"
                  required
                  min={from}
                  max={today}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              )}
              <Button type="submit" variant="gold">
                Apply
              </Button>
            </form>
          ) : (
            <span className="flex items-center gap-2 px-3 text-xs text-[#82622e]">
              <LuCalendarDays size={17} />
              {dateLabel}
            </span>
          )}
        </Panel>
        {error ? (
          <Panel>
            <p role="alert" className="mb-3 text-sm text-red-700">
              {error}
            </p>
            <Button onClick={() => dispatch(GetReport(range.from, range.to))}>Try again</Button>
          </Panel>
        ) : loading || !data ? (
          <div
            role="status"
            aria-label="Loading report"
            className="h-96 animate-pulse rounded-3xl bg-[#f8f5ef]"
          />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total orders"
                value={data.stats.orders}
                icon={LuCalendarDays}
                caption={dateLabel}
              />
              <StatCard
                label="Order value"
                value={money(data.stats.value)}
                icon={LuShoppingBag}
                caption="Including delivery"
              />
              <StatCard
                label="Received"
                value={money(data.stats.received)}
                icon={LuWallet}
                caption="Paid orders"
              />
              <StatCard
                label="Pending"
                value={money(data.stats.pending)}
                icon={LuClock}
                caption="Awaiting payment"
              />
            </div>
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={panelTitle}>Payment activity</h2>
                  <p className="text-xs text-stone-500">{data.interval} · Pakistan time</p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-6 border-t-2 border-[#b48a43]" />
                  Received
                  <span className="ml-3 w-6 border-t-2 border-dashed border-slate-500" />
                  Pending
                </div>
              </div>
              {data.stats.orders ? (
                <div className="mt-6 h-72 min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.series} margin={{ right: 14, top: 10 }}>
                      <defs>
                        <linearGradient id="reportGold" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#c59a52" stopOpacity={0.32} />
                          <stop offset="100%" stopColor="#c59a52" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="#eee8de" strokeDasharray="4 4" />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                        minTickGap={24}
                        tickMargin={10}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                        tickFormatter={(v) =>
                          Number(v).toLocaleString('en', { notation: 'compact' })
                        }
                      />
                      <Tooltip
                        formatter={(v) => money(Number(v))}
                        contentStyle={{
                          borderRadius: 16,
                          border: '1px solid #eee2ce',
                          fontSize: 12,
                        }}
                      />
                      <Area
                        dataKey="received"
                        name="Received"
                        type="monotone"
                        stroke="#ac7b2b"
                        strokeWidth={2.5}
                        fill="url(#reportGold)"
                        isAnimationActive={false}
                      />
                      <Area
                        dataKey="pending"
                        name="Pending"
                        type="monotone"
                        stroke="#64748b"
                        strokeDasharray="5 5"
                        strokeWidth={2}
                        fill="none"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-20 text-center text-sm text-stone-500">
                  No confirmed orders for these dates.
                </p>
              )}
            </Panel>
            <Panel>
              <h2 className={panelTitle}>Payment breakdown</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-right text-xs">
                  <thead className="bg-[#faf6ee] text-stone-600">
                    <tr>
                      {['Method', 'Orders', 'Received', 'Pending', 'Share of value'].map(
                        (label) => (
                          <th
                            key={label}
                            className="p-4 font-medium first:rounded-l-xl first:text-left last:rounded-r-xl"
                          >
                            {label}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {data.methods.map((row) => (
                      <tr key={row.method} className="border-b border-[#eee8df] last:border-0">
                        <th className="p-4 text-left font-medium">{row.method}</th>
                        <td className="p-4">{row.orders}</td>
                        <td className="p-4">{money(row.received)}</td>
                        <td className="p-4">{money(row.pending)}</td>
                        <td className="p-4 text-[#91651f]">{row.share}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </>
        )}
      </div>
    </>
  );
}
