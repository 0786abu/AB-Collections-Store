import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';
import { createToken, TOKEN_SECONDS, verifyToken } from '../src/backend/utils/token';
import { createOtp, otpDigest, readEmailCode } from '../src/backend/utils/otp';
import { registerSchema, passwordSchema, profileSchema } from '../src/backend/validation/auth';
import { readAuthBody } from '../src/backend/utils/request';
import { signupOtpEmail } from '../src/backend/templates/signupOtp';
import { passwordResetOtpEmail } from '../src/backend/templates/passwordResetOtp';
import { makeStore } from '../src/redux/store';
import { setProfile, setSession } from '../src/redux/slices/authSlice';
import { USER_STORAGE_KEY, readUserSummary } from '../src/lib/auth-storage';
import { api } from '../src/lib/api';
import {
  ExpireSession,
  GetSession,
  LoginUser,
  RegisterUser,
  VerifyRegistration,
} from '../src/redux/actions/authActions';

before(() => {
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  process.env.OTP_SECRET = randomBytes(48).toString('hex');
  process.env.EMAIL_JOB_SECRET = randomBytes(48).toString('hex');
  process.env.APP_ORIGIN = 'http://localhost:3000';
});

test('session uses a verifiable JWT with a fixed 30-day expiration', async () => {
  const session = await createToken('507f1f77bcf86cd799439011', 3, 'user');
  const verified = await verifyToken(session.token);
  assert.equal(verified?.userId, '507f1f77bcf86cd799439011');
  assert.equal(verified?.version, 3);
  assert.ok(Math.abs(session.expiresAt - Date.now() - TOKEN_SECONDS * 1000) < 2000);
  assert.ok(!session.token.includes('password'));
});

test('malformed, expired and wrong-audience tokens are rejected', async () => {
  assert.equal(await verifyToken('not-a-token'), null);
  const key = new TextEncoder().encode(process.env.JWT_SECRET);
  for (const settings of [
    { audience: 'ab-collections-web', expires: '-1s' },
    { audience: 'other-app', expires: '1h' },
  ]) {
    const token = await new SignJWT({ version: 0, role: 'user' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('507f1f77bcf86cd799439011')
      .setIssuer('ab-collections')
      .setAudience(settings.audience)
      .setIssuedAt()
      .setExpirationTime(settings.expires)
      .sign(key);
    assert.equal(await verifyToken(token), null);
  }
});

test('OTP jobs carry encrypted codes and bind verification to purpose and challenge', async () => {
  const email = 'customer@example.com';
  const job = await createOtp(email, 'signup');
  const code = await readEmailCode(job.encryptedCode);
  assert.match(code.otp, /^\d{6}$/);
  assert.equal(code.email, email);
  assert.equal(otpDigest(email, 'signup', code.challengeId, code.otp), job.challenge.digest);
  assert.notEqual(
    otpDigest(email, 'password-reset', code.challengeId, code.otp),
    job.challenge.digest,
  );
  assert.notEqual(otpDigest(email, 'signup', 'other-challenge', code.otp), job.challenge.digest);
  assert.ok(!JSON.stringify(job.challenge).includes(`"${code.otp}"`));
  assert.ok(Math.abs(job.challenge.expiresAt.getTime() - Date.now() - 600000) < 2000);
});

test('registration normalizes email and rejects mass-assignment fields', () => {
  const values = {
    name: 'Test Customer',
    email: ' CUSTOMER@Example.com ',
    password: 'SafePassword123!',
  };
  assert.equal(registerSchema.parse(values).email, 'customer@example.com');
  assert.equal(registerSchema.safeParse({ ...values, role: 'admin' }).success, false);
  assert.equal(registerSchema.safeParse({ ...values, emailVerified: true }).success, false);
  assert.equal(passwordSchema.safeParse('a'.repeat(73)).success, false);
  assert.equal(passwordSchema.safeParse('é'.repeat(37)).success, false);
  assert.equal(
    profileSchema.safeParse({
      name: 'Name',
      displayName: '',
      phone: '',
      city: '',
      province: '',
      email: 'new@example.com',
    }).success,
    false,
  );
});

test('JSON requests enforce origin, content type, size and valid JSON', async () => {
  function request(
    body: string,
    origin = 'http://localhost:3000',
    contentType = 'application/json',
  ) {
    return new Request('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': contentType },
      body,
    });
  }
  assert.equal((await readAuthBody(request('{}', 'https://other.example'))).response?.status, 403);
  assert.equal(
    (await readAuthBody(request('{}', 'http://localhost:3000', 'text/plain'))).response?.status,
    415,
  );
  assert.equal((await readAuthBody(request('{broken'))).response?.status, 400);
  assert.equal((await readAuthBody(request('x'.repeat(17000)))).response?.status, 413);
  assert.deepEqual((await readAuthBody(request('{"email":"hello@example.com"}'))).data, {
    email: 'hello@example.com',
  });
});

test('email templates have fixed subjects and explain code expiry', () => {
  assert.match(signupOtpEmail('123456').html, /123456/);
  assert.match(signupOtpEmail('123456').text, /10 minutes/);
  assert.notEqual(signupOtpEmail('123456').subject, passwordResetOtpEmail('123456').subject);
  assert.match(passwordResetOtpEmail('123456').text, /password has not changed/);
});

test('Redux actions release loading on failure, OTP signup does not create a session, and stale checks cannot undo login', async () => {
  const values = new Map<string, string>();
  const previousStorage = globalThis.localStorage;
  const previousWindow = globalThis.window;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  });
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      location: { search: '?next=https://example.com' },
      dispatchEvent: () => true,
    },
  });
  const previousAdapter = api.defaults.adapter;
  const store = makeStore();
  const destinations: string[] = [];
  const router = { push: (path: string) => destinations.push(path) };
  try {
    api.defaults.adapter = async () => {
      throw new Error('Unavailable');
    };
    assert.equal(
      await store.dispatch(LoginUser('user@example.com', 'Password123!', router)),
      false,
    );
    assert.equal(store.getState().auth.userloading, false);
    assert.equal(store.getState().auth.authenticated, false);
    assert.deepEqual(destinations, []);
    await store.dispatch(GetSession());
    assert.equal(
      store.getState().auth.checked,
      false,
      'A network failure must not mark an unknown session as logged out.',
    );

    api.defaults.adapter = async (config) => ({
      data: { success: true, message: 'Check email' },
      status: 202,
      statusText: 'Accepted',
      headers: {},
      config,
    });
    assert.equal(
      await store.dispatch(
        RegisterUser({ name: 'Test User', email: 'user@example.com', password: 'Password123!' }),
      ),
      true,
    );
    assert.equal(store.getState().auth.registerloading, false);
    assert.equal(store.getState().auth.user, null);

    let finishCheck: (() => void) | undefined;
    api.defaults.adapter = async (config) => {
      if (config.url === '/auth/session')
        await new Promise<void>((resolve) => {
          finishCheck = resolve;
        });
      return {
        data: {
          user: {
            name: config.url === '/auth/session' ? 'Old User' : 'Test User',
            email: 'user@example.com',
            phone: 'private',
            password: 'never-store',
          },
          expiresAt: Date.now() + 60000,
          message: 'Signed in',
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    const pending = store.dispatch(GetSession());
    await store.dispatch(LoginUser('user@example.com', 'Password123!', router));
    finishCheck?.();
    await pending;
    assert.equal(store.getState().auth.user?.name, 'Test User');
    assert.equal(store.getState().auth.userloading, false);
    assert.deepEqual(destinations, ['/account']);
    assert.deepEqual(JSON.parse(values.get(USER_STORAGE_KEY) || '{}'), {
      name: 'Test User',
      email: 'user@example.com',
    });
    store.dispatch(
      setProfile({
        id: 'old-user',
        name: 'Previous User',
        displayName: 'Previous',
        email: 'previous@example.com',
        phone: 'private',
        city: '',
        province: '',
      }),
    );
    await store.dispatch(VerifyRegistration('user@example.com', '123456', 'Password123!', router));
    assert.equal(store.getState().auth.profile, null);
    store.dispatch(ExpireSession(false));
    assert.equal(store.getState().auth.user, null);
    assert.equal(values.has(USER_STORAGE_KEY), false);

    values.set(
      USER_STORAGE_KEY,
      JSON.stringify({
        name: 'Saved',
        email: 'saved@example.com',
        role: 'admin',
        avatar: 'javascript:invalid',
      }),
    );
    store.dispatch(
      setSession({ user: { name: 'User', email: 'user@example.com' }, expiresAt: Date.now() - 1 }),
    );
    assert.deepEqual(readUserSummary(), {
      name: 'Saved',
      email: 'saved@example.com',
      avatar: undefined,
    });
    const avatar =
      'https://res.cloudinary.com/ab-test/image/upload/v1/ab-collections/avatars/photo.webp';
    values.set(
      USER_STORAGE_KEY,
      JSON.stringify({ name: 'Saved', email: 'saved@example.com', avatar }),
    );
    assert.equal(readUserSummary()?.avatar, avatar);
    values.set(
      USER_STORAGE_KEY,
      JSON.stringify({
        name: 'Saved',
        email: 'saved@example.com',
        avatar: avatar.replace('res.cloudinary.com', 'res.cloudinary.com.untrusted.example'),
      }),
    );
    assert.equal(readUserSummary()?.avatar, undefined);
  } finally {
    api.defaults.adapter = previousAdapter;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: previousStorage,
    });
    Object.defineProperty(globalThis, 'window', { configurable: true, value: previousWindow });
  }
});
