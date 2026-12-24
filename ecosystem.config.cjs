module.exports = {
  apps: [
    {
      name: 'ab-order-email',
      script: 'src/backend/workers/orderEmailWorker.ts',
      interpreter: 'node',
      interpreter_args: '--env-file=.env.local --import tsx',
      env: { NODE_ENV: 'production' },
      kill_timeout: 60000,
      time: true,
    },
    {
      name: 'ab-cart-cleanup',
      script: 'src/backend/workers/cartCleanupWorker.ts',
      interpreter: 'node',
      interpreter_args: '--env-file=.env.local --import tsx',
      env: { NODE_ENV: 'production' },
      kill_timeout: 65000,
      time: true,
    },
    {
      name: 'ab-web',
      script: 'node_modules/next/dist/bin/next',
      args: 'start --hostname 127.0.0.1',
      env: { NODE_ENV: 'production' },
      kill_timeout: 10000,
      time: true,
    },
    {
      name: 'ab-email-worker',
      script: 'src/backend/workers/emailWorker.ts',
      interpreter: 'node',
      interpreter_args: '--env-file=.env.local --import tsx',
      env: { NODE_ENV: 'production' },
      kill_timeout: 60000,
      time: true,
    },
  ],
};
