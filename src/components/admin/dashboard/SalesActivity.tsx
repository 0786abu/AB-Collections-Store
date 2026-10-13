"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LuChartNoAxesCombined } from "react-icons/lu";
import type { AdminOrder } from "../lib/types";
import Panel, { panelTitle } from "../ui/Panel";
import { money } from "../lib/utils";

type SalesPoint = {
  day: string;
  label: string;
  amount: number;
  count: number;
};

type SalesTooltipProps = {
  active?: boolean;
  payload?: Array<{
    payload?: SalesPoint;
  }>;
};

const compactAmount = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function SalesTooltip({
  active,
  payload,
}: SalesTooltipProps) {
  const point = payload?.[0]?.payload;

  if (!active || !point) return null;

  const dateLabel = new Date(
    `${point.day}T00:00:00Z`,
  ).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="min-w-[165px] rounded-[16px] border border-[#eadcc3] bg-white/95 p-3 shadow-[6px_8px_24px_#8b714e16,-3px_-3px_12px_#ffffff] backdrop-blur-lg">
      <p className="text-[10px] font-medium text-[#9c8c71]">
        {dateLabel}
      </p>

      <div className="mt-2 flex items-center gap-2">
        <span className="size-2 shrink-0 rounded-full bg-[#b58a43] shadow-[0_0_0_4px_#f5ecdb]" />

        <strong className="text-[17px] font-bold tracking-tight text-[#8c6428]">
          {money(point.amount)}
        </strong>
      </div>

      <div className="mt-3 border-t border-[#f0e8da] pt-2 text-[10px] text-[#a2947e]">
        {point.count} paid{" "}
        {point.count === 1 ? "order" : "orders"}
      </div>
    </div>
  );
}

export default function SalesActivity({
  orders,
}: {
  orders: AdminOrder[];
}) {
  const id = useId();
  const gradientId = `sales-fill-${id.replace(/:/g, "")}`;
  const reducedMotion = useReducedMotion();

  const [touchMode, setTouchMode] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(
      "(hover: none) and (pointer: coarse)",
    );

    const update = () => setTouchMode(media.matches);

    update();
    media.addEventListener("change", update);

    return () => media.removeEventListener("change", update);
  }, []);

  const data = useMemo<SalesPoint[]>(() => {
    const timestamps = orders
      .map((order) => new Date(order.placedAt).getTime())
      .filter(Number.isFinite);

    // Existing demo reference date.
    const newest = Math.max(
      ...timestamps,
      new Date("2026-10-12T00:00:00Z").getTime(),
    );

    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(
        newest - (6 - index) * 86400000,
      )
        .toISOString()
        .slice(0, 10);

      const paidOrders = orders.filter(
        (order) =>
          order.placedAt.startsWith(day) &&
          order.paymentStatus === "Paid" &&
          order.status !== "Cancelled",
      );

      return {
        day,
        label: new Date(
          `${day}T00:00:00Z`,
        ).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          timeZone: "UTC",
        }),
        amount: paidOrders.reduce(
          (sum, order) => sum + order.total,
          0,
        ),
        count: paidOrders.length,
      };
    });
  }, [orders]);

  const total = data.reduce(
    (sum, point) => sum + point.amount,
    0,
  );

  const paidCount = data.reduce(
    (sum, point) => sum + point.count,
    0,
  );

  const range = `${data[0].label} – ${data[data.length - 1].label}`;

  return (
    <Panel className="min-w-0 p-4! sm:p-5!">
      {/* Heading */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className={panelTitle}>Sales activity</h2>

          <p className="mt-1 text-[10px] text-[#a09480]">
            Collected payments · {range}
          </p>
        </div>

        <span className="inline-flex items-center gap-2 rounded-full border border-[#eadfc9] bg-[#fbf6ec] px-3 py-1.5 text-[10px] font-medium text-[#a08049]">
          <span className="size-1.5 rounded-full bg-[#b68c47]" />
          7 days
        </span>
      </div>

      {/* Summary */}
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[9px] uppercase tracking-[0.13em] text-[#a39277]">
            Total collected
          </span>

          <strong className="mt-1 block break-words text-[25px] font-bold leading-tight tracking-[-0.035em] text-[#92703b] sm:text-[29px]">
            {money(total)}
          </strong>
        </div>

        <span className="inline-flex items-center gap-1.5 pb-1 text-[10px] text-[#9e927e]">
          <span className="h-0.5 w-4 rounded-full bg-[#b68c47]" />
          Collected payments
        </span>
      </div>

      {/* Chart */}
      {paidCount > 0 ? (
        <div
          className="mt-4 h-[230px] min-w-0 w-full rounded-[18px] bg-gradient-to-b from-[#fdfbf7] to-white sm:h-[265px]"
          role="region"
          aria-label={`Collected payments from ${data[0].day} to ${data[data.length - 1].day}`}
        >
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            debounce={80}
          >
            <AreaChart
              data={data}
              accessibilityLayer
              margin={{
                top: 20,
                right: 14,
                left: 0,
                bottom: 4,
              }}
            >
              <defs>
                <linearGradient
                  id={gradientId}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#c6a269"
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="65%"
                    stopColor="#d9bf91"
                    stopOpacity={0.12}
                  />
                  <stop
                    offset="100%"
                    stopColor="#eadbc0"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                vertical={false}
                stroke="#ece6dc"
                strokeDasharray="3 5"
              />

              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tickMargin={12}
                height={34}
                minTickGap={20}
                interval="preserveStartEnd"
                padding={{ left: 8, right: 8 }}
                tick={{
                  fill: "#a09583",
                  fontSize: 10,
                }}
              />

              <YAxis
                domain={[0, "auto"]}
                axisLine={false}
                tickLine={false}
                tickCount={5}
                width={44}
                tickMargin={8}
                tickFormatter={(value: number) =>
                  compactAmount.format(value)
                }
                tick={{
                  fill: "#a09583",
                  fontSize: 10,
                }}
              />

              <Tooltip
                content={<SalesTooltip />}
                trigger={touchMode ? "click" : "hover"}
                isAnimationActive={false}
                offset={12}
                cursor={{
                  stroke: "#cfbd9a",
                  strokeWidth: 1,
                  strokeDasharray: "4 4",
                }}
              />

              <Area
                type="monotone"
                dataKey="amount"
                name="Collected payments"
                stroke="#b1873f"
                strokeWidth={2.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill={`url(#${gradientId})`}
                fillOpacity={1}
                dot={{
                  r: 3,
                  fill: "#ffffff",
                  stroke: "#b1873f",
                  strokeWidth: 1.8,
                }}
                activeDot={{
                  r: 5,
                  fill: "#b1873f",
                  stroke: "#ffffff",
                  strokeWidth: 3,
                }}
                isAnimationActive={!reducedMotion}
                animationBegin={0}
                animationDuration={650}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-4 grid h-[230px] place-content-center gap-3 rounded-[18px] border border-dashed border-[#eadfc9] bg-[#fdfbf7] px-5 text-center sm:h-[265px]">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-white bg-[#f7eedc] text-[#ae894b]">
            <LuChartNoAxesCombined size={23} />
          </span>

          <p className="text-[12px] font-medium text-[#887451]">
            No collected payments in this window.
          </p>

          <p className="max-w-xs text-[10px] leading-5 text-[#aa9d87]">
            Paid orders will appear here. Cancelled orders
            are excluded.
          </p>
        </div>
      )}

      {/* Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#eee7dc] pt-3">
        <span className="text-[10px] leading-5 text-[#a09480]">
          {paidCount > 0
            ? touchMode
              ? "Tap a day to see its total."
              : "Hover a day to see its total."
            : "Grouped by order date."}
        </span>

        <span className="rounded-full bg-[#faf4e8] px-2.5 py-1 text-[9px] font-medium text-[#a08049]">
          {paidCount} paid{" "}
          {paidCount === 1 ? "order" : "orders"}
        </span>
      </div>
    </Panel>
  );
}