import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Order from '../src/backend/models/Order';

async function simplifyOrders() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI required.');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  try {
    const database = mongoose.connection.db!;
    const collection = database.collection('orders');
    const legacy = await collection.find({ receipt: { $exists: true } }).toArray();
    const catalog = await database
      .collection('products')
      .find({}, { projection: { _id: 1, legacyId: 1 } })
      .toArray();
    const changes: { old: (typeof legacy)[number]; fields: mongoose.mongo.Document }[] = [];
    for (const old of legacy) {
      const receipt = old.receipt;
      const publicIds: string[] = [
        ...new Set<string>(
          receipt.lines.flatMap(
            (line: { kind: string; productIds?: string[]; productId?: string }) =>
              line.kind === 'bundle' ? line.productIds! : [line.productId!],
          ),
        ),
      ];
      const items = receipt.lines.map(
        (line: {
          id: string;
          kind: string;
          quantity: number;
          discountPercent?: number;
          productIds?: string[];
          productId?: string;
        }) => ({
          _id: new mongoose.Types.ObjectId(line.id),
          kind: line.kind,
          quantity: line.quantity,
          bundleDiscountPercent: line.kind === 'bundle' ? line.discountPercent || 0 : 0,
          couponSavings:
            receipt.details.find((detail: { id: string }) => detail.id === line.id)
              ?.couponSavings || 0,
          products: (line.kind === 'bundle' ? line.productIds! : [line.productId!]).map(
            (id: string) => {
              const snapshot = (receipt.lineProducts?.[line.id] || receipt.products).find(
                (product: { id: string }) => product.id === id,
              );
              assert.ok(snapshot, 'An order snapshot is missing.');
              const product =
                catalog.find((entry) => entry.legacyId === id || entry._id.toString() === id)
                  ?._id || old.inventory[publicIds.indexOf(id)]?.product;
              assert.ok(product, 'An order product reference is missing.');
              return {
                product,
                catalogId: id,
                name: snapshot.name,
                category: snapshot.category,
                slug: snapshot.slug,
                image: snapshot.images[0],
                price: snapshot.price,
                ...(snapshot.originalPrice != null
                  ? { originalPrice: snapshot.originalPrice }
                  : {}),
              };
            },
          ),
        }),
      );
      const fields = {
        items,
        subtotal: receipt.subtotal,
        productSavings: receipt.productSavings,
        bundleSavings: receipt.bundleSavings,
        couponSavings: receipt.couponSavings,
        couponCode: receipt.couponCode,
        couponPercent: receipt.couponPercent || 0,
        delivery: receipt.delivery,
        deliveryMethod: receipt.deliveryMethod,
        total: receipt.total,
        email: receipt.email,
        address: {
          name: receipt.address.name,
          phone: receipt.address.phone,
          street: receipt.address.street,
          city: receipt.address.city,
          province: receipt.address.province,
          postcode: receipt.address.postcode,
        },
      };
      const candidate: mongoose.mongo.Document = { ...old, ...fields, payment: { ...old.payment } };
      for (const field of ['receipt', 'cartItems', 'inventory', 'inventoryApplied', 'finalizedAt'])
        delete candidate[field];
      delete candidate.payment.cardBrand;
      delete candidate.payment.cardLast4;
      await new Order(candidate).validate();
      assert.equal(
        fields.total,
        old.payment.amount / 100,
        'Payment amount differs from the receipt.',
      );
      changes.push({ old, fields });
    }
    console.log(
      JSON.stringify({
        mode: process.argv.includes('--apply') ? 'apply' : 'preview',
        legacyOrders: changes.length,
      }),
    );
    if (!process.argv.includes('--apply') || !changes.length) return;
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        for (const { old, fields } of changes) {
          const result = await collection.updateOne(
            { _id: old._id, __v: old.__v, receipt: { $exists: true } },
            {
              $set: fields,
              $unset: {
                receipt: 1,
                cartItems: 1,
                inventory: 1,
                inventoryApplied: 1,
                finalizedAt: 1,
                'payment.cardBrand': 1,
                'payment.cardLast4': 1,
              },
              $inc: { __v: 1 },
            },
            { session },
          );
          assert.equal(result.modifiedCount, 1, 'Order changed during migration.');
          const saved = await collection.findOne({ _id: old._id }, { session });
          assert.ok(saved);
          assert.equal(saved.total, old.receipt.total);
          assert.equal(saved.items.length, old.receipt.lines.length);
          assert.equal(saved.receipt, undefined);
        }
      });
    } finally {
      await session.endSession();
    }
    console.log(
      JSON.stringify({
        migrated: changes.length,
        pricesAndTotalsPreserved: true,
        stockUnchanged: true,
      }),
    );
  } finally {
    await mongoose.disconnect();
  }
}
simplifyOrders().catch((error: unknown) => {
  console.error('Order simplification stopped.', {
    type: error instanceof Error ? error.name : 'UnknownError',
  });
  process.exitCode = 1;
});
