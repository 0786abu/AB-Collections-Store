import { NextResponse } from 'next/server';
import Order from '@/backend/models/Order';
import Product from '@/backend/models/Product';
import Cart from '@/backend/models/Cart';
import Wishlist from '@/backend/models/Wishlist';
import Coupon from '@/backend/models/Coupon';
import { orderData } from '@/backend/orders';
import { isAuthenticated } from '@/backend/utils/auth';
import { sendError } from '@/backend/utils/response';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const actor = await isAuthenticated();
    if (!actor) return sendError(401, 'Please sign in.');
    if (actor.role !== 'admin') return sendError(403, 'Admin access required.');
    const now = new Date();
    const start = new Date(now);
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - 6);
    const paidFilter = {
      'payment.status': 'paid',
      phase: 'confirmed',
      status: { $ne: 'Cancelled' },
    };
    const [
      totalOrders,
      activeOrders,
      lowStock,
      wishlistItems,
      totalProducts,
      activeCoupons,
      carts,
      payments,
      daily,
      recent,
      products,
    ] = await Promise.all([
      Order.countDocuments({ phase: 'confirmed' }),
      Order.countDocuments({ phase: 'confirmed', status: { $nin: ['Delivered', 'Cancelled'] } }),
      Product.countDocuments({
        publication: 'Published',
        $expr: { $lte: ['$stock', '$lowStock'] },
      }),
      Wishlist.countDocuments(),
      Product.countDocuments(),
      Coupon.countDocuments({
        active: true,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
        $expr: { $lt: [{ $add: ['$used', '$reserved'] }, '$usageLimit'] },
      }),
      Cart.aggregate([
        { $unwind: '$items' },
        { $match: { 'items.expiresAt': { $gt: now } } },
        {
          $group: {
            _id: null,
            count: { $sum: { $multiply: ['$items.quantity', { $size: '$items.products' }] } },
          },
        },
      ]),
      Order.aggregate([
        { $match: paidFilter },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Order.aggregate([
        { $match: { ...paidFilter, createdAt: { $gte: start, $lte: now } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'UTC' } },
            amount: { $sum: '$total' },
            count: { $sum: 1 },
          },
        },
      ]),
      Order.find({ phase: 'confirmed' }).sort({ createdAt: -1, _id: -1 }).limit(3).lean(),
      Product.find({ publication: 'Published' })
        .sort({ createdAt: -1, _id: -1 })
        .limit(3)
        .select('name images price')
        .lean(),
    ]);
    const sales = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start);
      date.setUTCDate(date.getUTCDate() + index);
      const day = date.toISOString().slice(0, 10);
      const row = daily.find((row) => row._id === day);
      return {
        day,
        label: date.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          timeZone: 'UTC',
        }),
        amount: row?.amount || 0,
        count: row?.count || 0,
      };
    });
    return NextResponse.json(
      {
        stats: {
          totalOrders,
          activeOrders,
          lowStock,
          wishlistItems,
          totalProducts,
          activeCoupons,
          cartItems: carts[0]?.count || 0,
          paymentsReceived: payments[0]?.total || 0,
        },
        sales,
        orders: recent.map((order) => orderData(order, true)),
        products: products.map((p) => ({
          id: p._id.toString(),
          name: p.name,
          images: p.images.map((image) => image.url),
          price: p.price,
        })),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch {
    return sendError(503, 'Dashboard could not be loaded. Please try again.');
  }
}
