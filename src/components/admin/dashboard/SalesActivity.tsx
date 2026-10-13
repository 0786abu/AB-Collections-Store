import type { AdminOrder } from "../lib/types";
import Panel, { panelTitle } from "../ui/Panel";
import { money } from "../lib/utils";
export default function SalesActivity({ orders }: { orders: AdminOrder[] }) {
  const newest = Math.max(
    ...orders.map((o) => new Date(o.placedAt).getTime()),
    new Date("2026-10-12").getTime(),
  );
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(newest - (6 - i) * 86400000).toISOString().slice(0, 10),
  );
  const values = days.map((day) =>
    orders
      .filter(
        (o) =>
          o.placedAt.startsWith(day) &&
          o.paymentStatus === "Paid" &&
          o.status !== "Cancelled",
      )
      .reduce((sum, o) => sum + o.total, 0),
  );
  const max = Math.max(...values, 1);
  const coords = values.map(
    (value, i) => `${38 + i * 82},${176 - (value / max) * 135}`,
  );
  const path = `M${coords.join(" L")}`;
  return (
    <Panel>
      <div className="mb-2 flex flex-wrap justify-between gap-2">
        <h2 className={panelTitle}>Sales activity</h2>
        <span className="rounded-xl border border-[#eee7dc] px-3 py-1 text-[10px] text-[#8c867a]">
          7 days · Collected payments
        </span>
      </div>
      <svg
        viewBox="0 0 580 220"
        role="img"
        aria-label="Collected payment totals over the last seven order dates"
        className="mt-3 w-full"
      >
        <defs>
          <linearGradient id="ab-admin-chart-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cba569" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#cba569" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[42, 86, 130, 176].map((y) => (
          <line
            key={y}
            x1="30"
            x2="544"
            y1={y}
            y2={y}
            stroke="#e9e4dc"
            strokeDasharray="3 4"
          />
        ))}
        <path
          d={`${path} L530,176 L38,176 Z`}
          fill="url(#ab-admin-chart-fill)"
        />
        <path
          d={path}
          fill="none"
          stroke="#af7e29"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {values.map((value, i) => (
          <g key={days[i]}>
            <circle
              cx={38 + i * 82}
              cy={176 - (value / max) * 135}
              r="3.2"
              fill="#fff"
              stroke="#af7e29"
              strokeWidth="1.8"
            >
              <title>
                {days[i]}: {money(value)}
              </title>
            </circle>
            <text
              x={38 + i * 82}
              y="202"
              textAnchor="middle"
              fill="#8c877d"
              fontSize="10"
            >
              {new Date(days[i]).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
              })}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex justify-between text-[10px] text-[#999082]">
        <span>Hover a point for its daily total.</span>
        <b className="text-[#a07736]">
          {money(values.reduce((s, v) => s + v, 0))}
        </b>
      </div>
    </Panel>
  );
}
