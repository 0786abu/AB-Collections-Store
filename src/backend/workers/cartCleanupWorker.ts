import mongoose from 'mongoose';
import Cart from '../models/Cart';
import { connectDatabase } from '../config/database';
let stopped = false;
async function cleanup() {
  await connectDatabase();
  const cutoff = new Date(Date.now() - 72 * 3600000);
  await Cart.updateMany(
    { checkoutOrder: null, 'items.addedAt': { $lte: cutoff } },
    { $pull: { items: { addedAt: { $lte: cutoff } } }, $inc: { __v: 1 } },
  );
}
async function run() {
  console.log('Cart cleanup worker started: 72-hour expiry, 10-minute sweep.');
  while (!stopped) {
    try {
      await cleanup();
    } catch {
      console.error('Cart cleanup failed; retrying in 10 minutes.');
    }
    if (!stopped)
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 600000);
        wake = () => {
          clearTimeout(timer);
          resolve();
        };
      });
  }
  await mongoose.disconnect();
}
let wake: (() => void) | undefined;
function stop() {
  stopped = true;
  wake?.();
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
void run();
