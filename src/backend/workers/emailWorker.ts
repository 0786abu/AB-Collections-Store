import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { Worker, UnrecoverableError } from 'bullmq';
import { connectDatabase } from '../config/database';
import { getQueueConnection, redisPrefix } from '../config/redis';
import User from '../models/User';
import { readEmailCode } from '../utils/otp';
import { signupOtpEmail } from '../templates/signupOtp';
import { passwordResetOtpEmail } from '../templates/passwordResetOtp';

async function startEmailWorker() {
  const { SMTP_USER, SMTP_PASS } = process.env;
  const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
  if (!SMTP_USER || !SMTP_PASS) throw new Error('SMTP_USER and SMTP_PASS are required');
  await connectDatabase();

  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });

  async function sendSignupOtpEmail(email: string, otp: string) {
    await transporter.sendMail({
      from: `AB Collections <${SMTP_USER}>`,
      to: email,
      ...signupOtpEmail(otp),
    });
  }

  async function sendPasswordResetOtpEmail(email: string, otp: string) {
    await transporter.sendMail({
      from: `AB Collections <${SMTP_USER}>`,
      to: email,
      ...passwordResetOtpEmail(otp),
    });
  }

  const worker = new Worker(
    'auth-email',
    async (job) => {
      const data: unknown = job.data;
      if (
        !data ||
        typeof data !== 'object' ||
        !('userId' in data) ||
        !('encryptedCode' in data) ||
        typeof data.userId !== 'string' ||
        !/^[a-f\d]{24}$/i.test(data.userId) ||
        typeof data.encryptedCode !== 'string'
      )
        throw new UnrecoverableError('Invalid email job');

      let code;
      try {
        code = await readEmailCode(data.encryptedCode);
      } catch {
        throw new UnrecoverableError('Email code expired or invalid');
      }

      if (job.name === 'signup-otp' && code.purpose === 'signup') {
        const user = await User.findOne({
          _id: data.userId,
          email: code.email,
          active: true,
          emailVerified: false,
          'signupOtp.challengeId': code.challengeId,
          'signupOtp.expiresAt': { $gt: new Date() },
        }).select('_id');
        if (user) await sendSignupOtpEmail(code.email, code.otp);
        return;
      }
      if (job.name === 'password-reset-otp' && code.purpose === 'password-reset') {
        const user = await User.findOne({
          _id: data.userId,
          email: code.email,
          active: true,
          emailVerified: true,
          'resetOtp.challengeId': code.challengeId,
          'resetOtp.expiresAt': { $gt: new Date() },
        }).select('_id');
        if (user) await sendPasswordResetOtpEmail(code.email, code.otp);
        return;
      }
      throw new UnrecoverableError('Unknown email purpose');
    },
    {
      prefix: redisPrefix,
      connection: { ...getQueueConnection(), maxRetriesPerRequest: null },
      concurrency: 2,
    },
  );

  worker.on('failed', (job) =>
    console.error('Authentication email failed', { jobId: job?.id, attempts: job?.attemptsMade }),
  );
  worker.on('error', () => console.error('Email worker connection unavailable'));
  console.log('Authentication email worker started');

  let closing = false;
  async function shutdown() {
    if (closing) return;
    closing = true;
    await worker.close();
    transporter.close();
    await mongoose.disconnect();
  }
  process.on('SIGTERM', () => void shutdown());
  process.on('SIGINT', () => void shutdown());
}

startEmailWorker().catch(async (error: unknown) => {
  console.error('Email worker could not start', {
    type: error instanceof Error ? error.name : 'UnknownError',
  });
  await mongoose.disconnect();
  process.exitCode = 1;
});
