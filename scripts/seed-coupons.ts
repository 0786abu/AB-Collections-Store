import mongoose from 'mongoose';
import Coupon from '../src/backend/models/Coupon';
import { connectDatabase } from '../src/backend/config/database';
async function seed() {
  await connectDatabase();
  await Coupon.init();
  const expiresAt = new Date(Date.now() + 90 * 86400000);
  for (const item of [
    { code: 'CUSTOM10', percent: 10, minimumEligible: 0 },
    { code: 'CART15', percent: 15, minimumEligible: 5000 },
    { code: 'FIRST5', percent: 5, minimumEligible: 0 },
  ]) {
    const exists = await Coupon.exists({ code: item.code });
    if (!exists)
      await Coupon.create({ ...item, expiresAt, active: true, usageLimit: 1000, perCustomer: 1 });
    console.log(
      item.code + ': ' + (exists ? 'existing record preserved' : item.percent + '% created'),
    );
  }
}
seed()
  .catch((error) => {
    console.error('Coupon seed failed', {
      type: error instanceof Error ? error.name : 'UnknownError',
    });
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
