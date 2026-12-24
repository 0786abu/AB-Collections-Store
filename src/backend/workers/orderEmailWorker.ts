import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { Queue, Worker } from 'bullmq';
import { connectDatabase } from '../config/database';
import { getQueueConnection, redisPrefix } from '../config/redis';
import Order from '../models/Order';
import User from '../models/User';
import { orderCreatedEmail } from '../templates/orderCreated';
import { orderStatusEmail } from '../templates/orderStatus';

async function start() {
  const { SMTP_USER, SMTP_PASS, APP_ORIGIN } = process.env;
  if (!SMTP_USER || !SMTP_PASS || !APP_ORIGIN) throw new Error('Missing email configuration');
  const origin = new URL(APP_ORIGIN);
  if (!['http:', 'https:'].includes(origin.protocol)) throw new Error('Invalid origin');
  await connectDatabase();
  const port = Number(process.env.SMTP_PORT || 587);
  const mail = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  const options = {
    prefix: redisPrefix,
    connection: { ...getQueueConnection(), maxRetriesPerRequest: null },
  };
  const queue = new Queue('order-email', options);
  queue.on('error', () => console.error('Order queue unavailable'));
  const worker = new Worker(
    'order-email',
    async (job) => {
      if (job.name === 'buyer-status') {
        const order = await Order.findById(job.data.orderId).select('email buyerEmails').lean();
        if (!order) return;
        const link = new URL('/account/orders/' + order._id, origin).href;
        for (const status of order.buyerEmails ?? []) {
          await mail.sendMail({
            from: 'AB Collections <' + SMTP_USER + '>',
            to: { name: '', address: order.email },
            ...orderStatusEmail(String(order._id), status, link),
          });
          await Order.updateOne({ _id: order._id }, { $pull: { buyerEmails: status } });
        }
        return;
      }
      const order = await Order.findOne({ _id: job.data.orderId, adminEmailPending: true })
        .select('phase status total payment.method')
        .lean();
      if (!order) return;
      if (order.phase === 'confirmed' && order.status !== 'Cancelled') {
        const admins = await User.distinct('email', {
          role: 'admin',
          active: true,
          emailVerified: true,
        });
        if (!admins.length) throw new Error('No active admin');
        const link = new URL('/admin/orders/' + order._id, origin).href;
        await mail.sendMail({
          from: 'AB Collections <' + SMTP_USER + '>',
          bcc: admins,
          ...orderCreatedEmail(String(order._id), order.total, order.payment.method, link),
        });
      }
      await Order.updateOne({ _id: order._id }, { $unset: { adminEmailPending: 1 } });
    },
    options,
  );
  worker.on('error', () => console.error('Order email worker unavailable'));
  worker.on('failed', (job) => console.error('Order email failed', job?.id));
  let stopped = false;
  let timer: ReturnType<typeof setTimeout>;
  async function enqueue() {
    try {
      const [orders, updates] = await Promise.all([
        Order.find({ adminEmailPending: true }).select('_id').limit(100).lean(),
        Order.find({ 'buyerEmails.0': { $exists: true } })
          .select('_id')
          .limit(100)
          .lean(),
      ]);
      const jobs = [
        ...orders.map((order) => ({ name: 'order-created', id: 'order-' + order._id, order })),
        ...updates.map((order) => ({ name: 'buyer-status', id: 'buyer-' + order._id, order })),
      ];
      if (jobs.length)
        await queue.addBulk(
          jobs.map(({ name, id, order }) => ({
            name,
            data: { orderId: String(order._id) },
            opts: {
              jobId: id,
              attempts: 5,
              backoff: { type: 'exponential', delay: 30000 },
              removeOnComplete: true,
              removeOnFail: true,
            },
          })),
        );
    } catch {
      console.error('Order email enqueue failed, will retry');
    }
    if (!stopped) timer = setTimeout(enqueue, 15000);
  }
  async function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    await worker.close();
    await queue.close();
    mail.close();
    await mongoose.disconnect();
  }
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
  console.log('Order email worker started');
  await enqueue();
}
start().catch(() => {
  console.error('Check order email worker configuration');
  process.exitCode = 1;
});
