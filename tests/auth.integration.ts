import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import mongoose from 'mongoose';
import Redis from 'ioredis';
import { Queue } from 'bullmq';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import sharp from 'sharp';
import { readEmailCode } from '../src/backend/utils/otp';

async function availablePort() {
  const server = net.createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const port = address.port;
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return port;
}

async function waitFor(check: () => Promise<boolean>, milliseconds = 60000) {
  const start = Date.now();
  while (Date.now() - start < milliseconds) {
    try {
      if (await check()) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Timed out starting isolated authentication services');
}

async function run() {
  const redisExecutable = process.env.AUTH_TEST_REDIS_BIN;
  if (!redisExecutable) throw new Error('Set AUTH_TEST_REDIS_BIN to a Redis 7/8 executable');
  const redisPort = await availablePort();
  const webPort = await availablePort();
  const directory = await mkdtemp(path.join(tmpdir(), 'ab-auth-integration-'));
  const origin = `http://127.0.0.1:${webPort}`;
  const environment = `test-${randomUUID()}`;
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  process.env.OTP_SECRET = randomBytes(48).toString('hex');
  process.env.EMAIL_JOB_SECRET = randomBytes(48).toString('hex');

  let mongo: MongoMemoryServer | undefined;
  let redisProcess: ChildProcess | undefined;
  let web: ChildProcess | undefined;
  let redis: Redis | undefined;
  let queue: Queue | undefined;
  let serverOutput = '';
  try {
    mongo = await MongoMemoryServer.create({
      binary: process.env.AUTH_TEST_MONGOD_BIN
        ? {
            systemBinary: process.env.AUTH_TEST_MONGOD_BIN,
            version: process.env.AUTH_TEST_MONGOD_VERSION,
          }
        : undefined,
      instance: { dbName: 'auth_test', ip: '127.0.0.1' },
    });
    redisProcess = spawn(
      redisExecutable,
      [
        '--bind',
        '127.0.0.1',
        '--port',
        String(redisPort),
        '--save',
        '',
        '--appendonly',
        'no',
        '--maxmemory-policy',
        'noeviction',
      ],
      {
        cwd: directory,
        windowsHide: true,
        stdio: 'ignore',
      },
    );
    redisProcess.on('error', (error) => console.error('Test Redis startup error', error.name));
    redis = new Redis(redisPort, '127.0.0.1', { maxRetriesPerRequest: 1, connectTimeout: 1000 });
    redis.on('error', () => {});
    await waitFor(async () => (await redis!.ping()) === 'PONG');
    const version = await redis.info('server');
    assert.match(version, /redis_version:(7|8)\./, 'Integration tests require Redis 7/8');

    await mongoose.connect(mongo.getUri());
    const { default: User } = await import('../src/backend/models/User');
    await User.init();
    queue = new Queue('auth-email', {
      prefix: `ab:${environment}`,
      connection: { host: '127.0.0.1', port: redisPort },
    });
    web = spawn(
      process.execPath,
      [
        '--require',
        path.resolve('tests/cloudinary-mock.cjs'),
        'node_modules/next/dist/bin/next',
        'start',
        '--hostname',
        '127.0.0.1',
        '--port',
        String(webPort),
      ],
      {
        cwd: process.cwd(),
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {
          ...process.env,
          NODE_ENV: 'production',
          APP_ORIGIN: origin,
          APP_ENV: environment,
          MONGODB_URI: mongo.getUri(),
          REDIS_AUTH_URL: `redis://127.0.0.1:${redisPort}`,
          REDIS_QUEUE_URL: `redis://127.0.0.1:${redisPort}`,
          TRUST_PROXY: 'true',
          CLOUDINARY_CLOUD_NAME: 'auth-test',
          CLOUDINARY_API_KEY: 'isolated-test-key',
          CLOUDINARY_API_SECRET: 'isolated-test-secret',
          AUTH_TEST_CLOUDINARY_DIR: directory,
        },
      },
    );
    web.stdout?.on('data', (data: Buffer) => {
      serverOutput = (serverOutput + data.toString()).slice(-8000);
    });
    web.stderr?.on('data', (data: Buffer) => {
      serverOutput = (serverOutput + data.toString()).slice(-8000);
    });
    await waitFor(async () => (await fetch(`${origin}/login`)).ok);

    let ip = 1;
    async function request(
      endpoint: string,
      body?: unknown,
      cookie = '',
      method = body === undefined ? 'GET' : 'POST',
      overrideOrigin = origin,
    ) {
      const response = await fetch(`${origin}${endpoint}`, {
        method,
        redirect: 'manual',
        headers: {
          'Content-Type': 'application/json',
          Origin: overrideOrigin,
          Cookie: cookie,
          'X-Real-IP': `192.0.2.${(ip++ % 250) + 1}`,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = response.headers.get('content-type')?.includes('application/json')
        ? await response.json()
        : null;
      return { response, data, cookie: response.headers.get('set-cookie')?.split(';')[0] || '' };
    }
    async function codeFor(email: string, purpose: string) {
      const jobs = await queue!.getJobs(['waiting', 'delayed', 'failed']);
      for (const job of jobs.reverse()) {
        if (job.name !== purpose) continue;
        const payload: unknown = job.data;
        assert.ok(
          payload &&
            typeof payload === 'object' &&
            'encryptedCode' in payload &&
            typeof payload.encryptedCode === 'string',
        );
        const code = await readEmailCode(payload.encryptedCode);
        if (code.email === email) {
          assert.ok(!('otp' in payload), 'Plain OTP must not be stored in queue payload');
          return code.otp;
        }
      }
      throw new Error('Expected an encrypted email job');
    }

    const email = 'first@example.com';
    const password = 'CustomerPassword123!';
    const registration = { name: 'First Customer', email, password };
    assert.equal((await request('/api/auth/me')).response.status, 401);
    assert.equal((await request('/account')).response.status, 307);
    assert.equal(
      (await request('/api/auth/register', { ...registration, role: 'admin' })).response.status,
      400,
    );
    assert.equal(
      (await request('/api/auth/register', registration, '', 'POST', 'https://untrusted.example'))
        .response.status,
      403,
    );
    assert.equal((await request('/api/auth/register', registration)).response.status, 202);
    const saved = await User.findOne({ email }).select('+password +signupOtp');
    assert.ok(saved);
    assert.equal(saved.emailVerified, false);
    assert.notEqual(saved.password, password);
    assert.match(saved.password, /^\$2[ab]\$12\$/);
    assert.equal((await request('/api/auth/login', { email, password })).response.status, 401);
    const otp = await codeFor(email, 'signup-otp');
    assert.equal(
      (await request('/api/auth/verify-otp', { email, otp: '000000', password })).response.status,
      400,
    );
    const verified = await request('/api/auth/verify-otp', { email, otp, password });
    assert.equal(verified.response.status, 200);
    assert.ok(verified.cookie);
    assert.match(verified.response.headers.get('set-cookie') || '', /HttpOnly/i);
    assert.match(verified.response.headers.get('set-cookie') || '', /Secure/i);
    assert.match(verified.response.headers.get('set-cookie') || '', /Max-Age=2592000/);
    assert.ok(!JSON.stringify(verified.data).includes('tokenVersion'));
    assert.ok(!JSON.stringify(verified.data).includes('password'));
    assert.equal(
      (await request('/api/auth/verify-otp', { email, otp, password })).response.status,
      400,
    );
    console.log('PASS registration and request validation checks');

    const cookie = verified.cookie;
    assert.equal((await request('/admin', undefined, cookie)).response.status, 307);
    const profile = await request('/api/auth/me', undefined, cookie);
    assert.equal(profile.response.status, 200);
    assert.equal(profile.data.user.email, email);
    assert.match(profile.response.headers.get('cache-control') || '', /no-store/);
    const cacheKeys = await redis.keys(`ab:${environment}:profile:*`);
    assert.ok(cacheKeys.length > 0);
    for (const key of cacheKeys) assert.ok((await redis.ttl(key)) > 1700);
    assert.equal(
      (await request('/api/auth/me', { name: 'Other', role: 'admin' }, cookie, 'PATCH')).response
        .status,
      400,
    );
    const updated = await request(
      '/api/auth/me',
      {
        name: 'Updated Customer',
        displayName: 'Updated',
        phone: '',
        city: 'Lahore',
        province: 'Punjab',
      },
      cookie,
      'PATCH',
    );
    assert.equal(updated.response.status, 200);
    assert.equal(
      (await request('/api/auth/me', undefined, cookie)).data.user.name,
      'Updated Customer',
    );
    const session = await request('/api/auth/session', undefined, cookie);
    assert.deepEqual(Object.keys(session.data.user).sort(), ['email', 'name']);
    const image = await sharp({
      create: { width: 16, height: 16, channels: 3, background: '#b38b4d' },
    })
      .png()
      .toBuffer();
    function uploadPhoto() {
      const photo = new FormData();
      photo.append('avatar', new Blob([image], { type: 'image/png' }), 'photo.png');
      return fetch(`${origin}/api/auth/avatar`, {
        method: 'POST',
        headers: { Origin: origin, Cookie: cookie },
        body: photo,
      });
    }
    async function cloudinaryEvents(): Promise<
      {
        operation: string;
        publicId: string;
        webp?: boolean;
        invalidate?: boolean;
        overwrite?: boolean;
      }[]
    > {
      return (await readFile(path.join(directory, 'cloudinary-events.jsonl'), 'utf8'))
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line));
    }
    const upload = await uploadPhoto();
    assert.equal(upload.status, 200);
    const uploaded = await upload.json();
    assert.match(
      uploaded.user.avatar,
      /^https:\/\/res\.cloudinary\.com\/auth-test\/image\/upload\//,
    );
    assert.equal('avatarPublicId' in uploaded.user, false);
    const firstAsset = (await cloudinaryEvents())[0];
    assert.equal(firstAsset.webp, true);
    assert.equal(firstAsset.overwrite, false);
    assert.equal(
      (await User.findOne({ email }).select('+avatarPublicId'))?.avatarPublicId,
      firstAsset.publicId,
    );

    const replacement = await uploadPhoto();
    assert.equal(replacement.status, 200);
    const replacementData = await replacement.json();
    assert.notEqual(replacementData.user.avatar, uploaded.user.avatar);
    assert.equal(
      (await request('/api/auth/me', undefined, cookie)).data.user.avatar,
      replacementData.user.avatar,
    );
    assert.ok(
      (await cloudinaryEvents()).some(
        (event) =>
          event.operation === 'destroy' &&
          event.publicId === firstAsset.publicId &&
          event.invalidate,
      ),
    );

    await writeFile(
      path.join(directory, 'cloudinary-controls.json'),
      JSON.stringify({ failUpload: true }),
    );
    assert.equal((await uploadPhoto()).status, 503);
    assert.equal(
      (await request('/api/auth/me', undefined, cookie)).data.user.avatar,
      replacementData.user.avatar,
    );
    await writeFile(path.join(directory, 'cloudinary-controls.json'), '{}');
    const invalidPhoto = new FormData();
    invalidPhoto.append(
      'avatar',
      new Blob(['<svg><script>alert(1)</script></svg>'], { type: 'image/png' }),
      'fake.png',
    );
    assert.equal(
      (
        await fetch(`${origin}/api/auth/avatar`, {
          method: 'POST',
          headers: { Origin: origin, Cookie: cookie },
          body: invalidPhoto,
        })
      ).status,
      400,
    );
    await writeFile(
      path.join(directory, 'cloudinary-controls.json'),
      JSON.stringify({ holdUpload: true }),
    );
    const previousEvents = (await cloudinaryEvents()).length;
    const pendingPhoto = uploadPhoto();
    await waitFor(async () => (await cloudinaryEvents()).length > previousEvents);
    const pendingAsset = (await cloudinaryEvents()).at(-1)!;
    assert.equal(
      (
        await request(
          '/api/auth/me',
          {
            name: 'Concurrent Update',
            displayName: 'Updated',
            phone: '',
            city: 'Lahore',
            province: 'Punjab',
          },
          cookie,
          'PATCH',
        )
      ).response.status,
      200,
    );
    await writeFile(path.join(directory, 'cloudinary-release'), 'ready');
    assert.equal((await pendingPhoto).status, 409);
    assert.equal(
      (await request('/api/auth/me', undefined, cookie)).data.user.avatar,
      replacementData.user.avatar,
    );
    assert.ok(
      (await cloudinaryEvents()).some(
        (event) => event.operation === 'destroy' && event.publicId === pendingAsset.publicId,
      ),
    );
    console.log(
      'PASS Cloudinary avatar replacement, cleanup, validation and failure handling (SDK mocked)',
    );
    console.log(
      'PASS profile: authenticated reads, 30-minute Redis cache, update invalidation, no role assignment',
    );

    assert.equal(
      (
        await request(
          '/api/auth/change-password',
          { current: 'IncorrectPassword', password: 'Replacement123!' },
          cookie,
        )
      ).response.status,
      400,
    );
    const changed = await request(
      '/api/auth/change-password',
      { current: password, password: 'Replacement123!' },
      cookie,
    );
    assert.equal(changed.response.status, 200);
    assert.equal((await request('/api/auth/session', undefined, cookie)).response.status, 401);
    assert.equal(
      (await request('/api/auth/session', undefined, changed.cookie)).response.status,
      200,
    );
    assert.equal((await request('/api/auth/login', { email, password })).response.status, 401);

    assert.equal((await request('/api/auth/forgot-password', { email })).response.status, 202);
    const resetOtp = await codeFor(email, 'password-reset-otp');
    assert.equal(
      (
        await request('/api/auth/reset-password', {
          email,
          otp: resetOtp,
          password: 'ResetPassword123!',
        })
      ).response.status,
      200,
    );
    assert.equal(
      (
        await request('/api/auth/reset-password', {
          email,
          otp: resetOtp,
          password: 'OtherPassword123!',
        })
      ).response.status,
      400,
    );
    assert.equal(
      (await request('/api/auth/session', undefined, changed.cookie)).response.status,
      401,
    );
    const login = await request('/api/auth/login', { email, password: 'ResetPassword123!' });
    assert.equal(login.response.status, 200);
    assert.equal((await request('/api/auth/logout', {}, login.cookie)).response.status, 200);
    assert.equal((await request('/api/auth/me', undefined, login.cookie)).response.status, 401);
    console.log('PASS session lifecycle checks');

    const unverified = { name: 'Limited Customer', email: 'limited@example.com', password };
    assert.equal((await request('/api/auth/register', unverified)).response.status, 202);
    const limitedCode = await codeFor(unverified.email, 'signup-otp');
    for (let attempt = 0; attempt < 5; attempt++) {
      assert.equal(
        (
          await request('/api/auth/verify-otp', {
            email: unverified.email,
            otp: '000000',
            password,
          })
        ).response.status,
        400,
      );
    }
    assert.equal(
      (
        await request('/api/auth/verify-otp', {
          email: unverified.email,
          otp: limitedCode,
          password,
        })
      ).response.status,
      400,
    );
    for (let attempt = 0; attempt < 3; attempt++) {
      assert.equal(
        (await request('/api/auth/resend-otp', { email: 'unknown@example.com' })).response.status,
        202,
      );
    }
    const limited = await request('/api/auth/resend-otp', { email: 'unknown@example.com' });
    assert.equal(limited.response.status, 429);
    assert.ok(Number(limited.response.headers.get('retry-after')) > 0);
    console.log('PASS abuse control checks');

    const second = { name: 'Second Customer', email: 'second@example.com', password };
    assert.equal((await request('/api/auth/register', second)).response.status, 202);
    const secondCode = await codeFor(second.email, 'signup-otp');
    const concurrent = await Promise.all([
      request('/api/auth/verify-otp', { email: second.email, otp: secondCode, password }),
      request('/api/auth/verify-otp', { email: second.email, otp: secondCode, password }),
    ]);
    assert.deepEqual(concurrent.map((result) => result.response.status).sort(), [200, 400]);
    const secondCookie = concurrent.find((result) => result.response.status === 200)!.cookie;
    assert.equal(
      (await request('/api/auth/me', undefined, secondCookie)).data.user.email,
      second.email,
    );
    await User.updateOne({ email: second.email }, { $set: { active: false } });
    assert.equal((await request('/api/auth/me', undefined, secondCookie)).response.status, 401);
    console.log(
      'PASS concurrent verification, separate-account cache scope and disabled-account access checks',
    );
    console.log('Authentication integration checks passed. No SMTP email was sent.');
  } catch (error) {
    console.error(serverOutput);
    throw error;
  } finally {
    web?.kill();
    await queue?.close();
    await redis?.quit();
    redisProcess?.kill();
    await mongoose.disconnect();
    await mongo?.stop();
  }
}

run().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
