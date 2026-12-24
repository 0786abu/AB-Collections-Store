import { Queue } from 'bullmq';
import { getQueueConnection, redisPrefix } from '../config/redis';

const queues = globalThis as typeof globalThis & { emailQueue?: Queue; emailQueueUrl?: string };

function getEmailQueue() {
  const url = process.env.REDIS_QUEUE_URL;
  if (queues.emailQueue && queues.emailQueueUrl !== url) {
    void queues.emailQueue
      .disconnect()
      .catch(() => console.error('Previous email queue connection unavailable'));
    queues.emailQueue = undefined;
  }
  if (!queues.emailQueue) {
    queues.emailQueue = new Queue('auth-email', {
      prefix: redisPrefix,
      connection: { ...getQueueConnection(), maxRetriesPerRequest: 1, enableOfflineQueue: false },
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: true,
        removeOnFail: { age: 3600, count: 100 },
      },
    });
    queues.emailQueue.on('error', () => console.error('Email queue unavailable'));
    queues.emailQueueUrl = url;
  }
  return queues.emailQueue;
}

export async function queueSignupOtp(userId: string, challengeId: string, encryptedCode: string) {
  await getEmailQueue().add(
    'signup-otp',
    { userId, encryptedCode },
    { jobId: `signup-${challengeId}` },
  );
}

export async function queuePasswordResetOtp(
  userId: string,
  challengeId: string,
  encryptedCode: string,
) {
  await getEmailQueue().add(
    'password-reset-otp',
    { userId, encryptedCode },
    { jobId: `reset-${challengeId}` },
  );
}
