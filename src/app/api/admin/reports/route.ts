import Order from '@/backend/models/Order';
import { isAuthenticated } from '@/backend/utils/auth';
import { sendError } from '@/backend/utils/response';

export async function GET(request: Request) {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const params = new URL(request.url).searchParams;
    const zone = 'Asia/Karachi';
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: zone });
    const from = params.get('from') ?? today;
    const to = params.get('to') ?? from;
    for (const date of [from, to]) {
      const parsed = new Date(date + 'T00:00:00Z');
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== date
      )
        return sendError(400, 'Choose valid dates.');
    }
    if (from > to || to > today)
      return sendError(400, 'Choose a date range ending today or earlier.');
    const start = new Date(from + 'T00:00:00+05:00');
    const end = new Date(to + 'T00:00:00+05:00');
    end.setUTCDate(end.getUTCDate() + 1);
    const days = (+end - +start) / 86400000;
    const hourly = days === 1;
    const monthly = days > 93;
    const format = hourly ? '%H' : monthly ? '%Y-%m' : '%Y-%m-%d';
    const sums = {
      orders: { $sum: 1 },
      value: { $sum: '$total' },
      received: { $sum: { $cond: [{ $eq: ['$payment.status', 'paid'] }, '$total', 0] } },
      pending: { $sum: { $cond: [{ $eq: ['$payment.status', 'pending'] }, '$total', 0] } },
    };
    const [result] = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lt: end },
          phase: 'confirmed',
          status: { $ne: 'Cancelled' },
        },
      },
      {
        $facet: {
          stats: [{ $group: { _id: null, ...sums } }],
          methods: [{ $group: { _id: '$payment.method', ...sums } }],
          series: [
            {
              $group: {
                _id: { $dateToString: { date: '$createdAt', format, timezone: zone } },
                ...sums,
              },
            },
          ],
        },
      },
    ]);
    const empty = { orders: 0, value: 0, received: 0, pending: 0 };
    const stats = result.stats[0] ?? empty;
    const methods = ['Stripe', 'Cash on delivery'].map((method) => {
      const row = result.methods.find((r: { _id: string }) => r._id === method) ?? empty;
      return {
        ...row,
        method,
        share: stats.value ? Math.round((row.value / stats.value) * 1000) / 10 : 0,
      };
    });
    const points = new Map<string, { received: number; pending: number }>(
      result.series.map((row: { _id: string }) => [row._id, row]),
    );
    const series = [];
    const cursor = new Date(from + 'T00:00:00Z');
    if (monthly) cursor.setUTCDate(1);
    while (cursor.toISOString().slice(0, 10) <= to) {
      const iso = cursor.toISOString();
      const key = hourly ? iso.slice(11, 13) : iso.slice(0, monthly ? 7 : 10);
      const label = hourly
        ? key + ':00'
        : cursor.toLocaleDateString('en-GB', {
            timeZone: 'UTC',
            month: 'short',
            ...(monthly ? { year: 'numeric' } : { day: 'numeric' }),
          });
      const point = points.get(key);
      series.push({ label, received: point?.received ?? 0, pending: point?.pending ?? 0 });
      if (hourly) cursor.setUTCHours(cursor.getUTCHours() + 1);
      else if (monthly) cursor.setUTCMonth(cursor.getUTCMonth() + 1);
      else cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return Response.json(
      {
        from,
        to,
        stats,
        methods,
        series,
        interval: hourly ? 'Hourly' : monthly ? 'Monthly' : 'Daily',
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Reports could not be loaded. Please try again.');
  }
}
