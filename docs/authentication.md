# Authentication

Authentication is implemented; catalog, checkout/order processing and the remaining admin operations still use the existing frontend demo data.

## Local setup

Use Node.js 24 LTS. Copy `.env.example` to `.env.local` and fill in MongoDB, Redis and SMTP credentials. Generate three independent random secrets for `JWT_SECRET`, `OTP_SECRET` and `EMAIL_JOB_SECRET` (at least 32 bytes each). Never use example or shared production secrets.

`JWT_SECRET` signs login tokens. `OTP_SECRET` is the private server key used to create the HMAC verification digest for a signup/reset code; it is not the six-digit code emailed to the user. `EMAIL_JOB_SECRET` encrypts that short-lived code in the email queue so the worker can read and deliver it. Keep all three server-only and different. Generate each value separately with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Profile images upload to Cloudinary. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` in `.env.local` using your Cloudinary account's credentials, then restart the application. These values are never sent to the browser. No Multer or unsigned upload preset is needed.

The existing frontend action sends multipart `FormData` to the authenticated avatar API. The API limits the body to 2 MB plus multipart overhead, decodes JPEG/PNG/WebP bytes, re-encodes a 512px WebP, and streams it to Cloudinary. MongoDB stores the HTTPS delivery URL and a private `avatarPublicId`. Redux/local storage continue to receive only the display URL. The API increments `profileVersion` so the next profile read uses fresh data.

Replacing a photo saves the new reference before deleting the previous Cloudinary asset. A concurrent profile update rejects the stale image write and removes its unused upload. On an uncertain database failure, cleanup checks whether the new asset was saved before deleting it. Cleanup is best effort: provider outages or an interrupted upload can leave an orphaned asset that needs later cleanup. Existing local-only photos need re-uploading; new avatars no longer use server filesystem storage.

Run MongoDB and one private Redis 7/8 instance. Set `REDIS_AUTH_URL` and `REDIS_QUEUE_URL` to the same Redis URL, port and database. Local development uses Redis 8 on port 6379. Cache/rate-limit commands and BullMQ keep separate client connections to this one server because workers need their own blocking connections. Use `noeviction`, persistent storage and AOF so queue jobs and rate-limit counters are retained. Monitor memory; a full or unavailable limiter rejects authentication requests instead of silently removing protection.

Next.js reads `.env.local`, not `.env.example`. Keep actual runtime values in `.env.local` and restart the server after configuration changes. The shared server must support BullMQ; the old Redis 5 Windows service is stopped and disabled. Local shared Redis binaries, persistence and migration backups are ignored in `data/redis-queue/`. Deployment should run Redis as a managed service.

On this Windows development machine, the current user's Startup folder contains `AB Collections Redis 8.lnk`. It starts the project's local Redis 8 binary hidden on port 6379 at Windows login, using the existing AOF data. The email worker is still a separate process; run `npm run worker:email` when needed.

```bash
npm ci
npm run dev
```

Start the email worker in a second terminal:

```bash
npm run worker:email
```

Gmail SMTP defaults to `smtp.gmail.com:587`; set `SMTP_USER` and `SMTP_PASS` to an email address and an app password. For another SMTP provider, change `SMTP_HOST` and `SMTP_PORT`. Port 465 uses implicit TLS; other ports require STARTTLS. Production mail requires a verified sending identity and the provider's delivery configuration.

Registration and password reset enqueue emails; they do not send mail inside an HTTP request. If enqueueing fails, the API returns 503. An unverified account/challenge may remain; resend the code after service recovery. A 202 means queued, not delivered. Failed deliveries remain visible as bounded failed BullMQ jobs. Do not log job payloads or decrypted codes. OTPs expire after 10 minutes; resending replaces the previous challenge. SMTP retries can deliver the same email more than once when delivery acknowledgement is uncertain.

## Routes

| Method | Route                       | Purpose                                                                   |
| ------ | --------------------------- | ------------------------------------------------------------------------- |
| POST   | `/api/auth/register`        | Validate name/email/password, bcrypt hash, queue signup OTP               |
| POST   | `/api/auth/verify-otp`      | Verify email, OTP and signup password; issue session                      |
| POST   | `/api/auth/resend-otp`      | Replace and queue pending signup code                                     |
| POST   | `/api/auth/login`           | Verify credentials and email verification; issue session                  |
| POST   | `/api/auth/logout`          | Revoke all user sessions and clear browser cookie                         |
| GET    | `/api/auth/session`         | Validate session; return name/email/avatar and expiry                     |
| GET    | `/api/auth/me`              | Return full safe profile, using Redis cache                               |
| PATCH  | `/api/auth/me`              | Update allowed profile fields and invalidate cached profile               |
| POST   | `/api/auth/avatar`          | Validate/re-encode a photo; save URL and invalidate profile cache         |
| POST   | `/api/auth/forgot-password` | Queue a reset code if an eligible account exists                          |
| POST   | `/api/auth/reset-password`  | Consume code, change password, revoke sessions                            |
| POST   | `/api/auth/change-password` | Verify current password; rotate current session and revoke other sessions |

All JSON mutations require an exact `Origin` matching `APP_ORIGIN` and `application/json`. Uploads use multipart form data and the same origin requirement. Request schemas reject unknown fields, including role, verification and token-version fields. Email changes are deliberately read-only until a separate email-verification flow exists.

The only database model added is `src/backend/models/User.ts`. It contains basic profile fields, a bcrypt password hash, role/account state, token/profile versions and short-lived signup/reset challenge metadata. Public registration always creates a normal user. Promote an already verified account through trusted database administration; there is no public admin registration or default admin password.

## Sessions and state

JWTs use JOSE with a pinned algorithm, issuer, audience, subject and expiry. Lifetime is exactly 30 days. The JWT is stored only in a host-only HttpOnly cookie (`Secure` in production, `SameSite=Lax`, `Path=/`). It is never returned to Redux or local storage.

`isAuthenticated()` verifies the JWT and checks the current database account state and token version. This small database read is intentional: a cached profile cannot keep a revoked or disabled account authorized for 30 minutes. Controllers receive the verified actor as a local variable; Next.js Route Handlers do not use Express `req.user` middleware.

Logout increments `tokenVersion`, so it signs out **all devices**. Password reset also revokes all sessions. Password change increments the version and issues a new cookie only for the current browser. Trusted role/account changes take effect at backend checks immediately; increment tokenVersion as part of administrative security changes to revoke all existing JWTs.

Profile data is cached in Redis for 1,800 seconds, scoped by user ID and `profileVersion`. Profile/photo updates increment that version, making old keys unreachable immediately; old keys expire naturally. Redis profile-read failure falls back to MongoDB. Database failure never authorizes a user from local storage or an old cached permission.

`auth.user` holds the display summary. Local storage `ab_collections_user` contains **only name, email and avatar URL**. It is hydrated after mount, then `/auth/session` verifies the real cookie. `auth.profile` is fetched from `/auth/me` when the profile screen opens and is not persisted. Tokens/passwords/OTPs are not stored in browser storage.

The flow is `form handler -> separate action -> API -> dispatch -> slice`. Actions own try/catch/finally, independent loading flags and toasts. Slice reducers only change state. The client checks the known expiry, validates again on focus and every five minutes, and clears state on protected-request 401s. Requests already in progress cannot restore an old session after a successful login/logout. An inactive/suspended tab is checked again when it becomes visible. Server expiry is always enforced, even if the browser timer is delayed.

`src/proxy.js` handles optimistic account/admin/checkout redirects. Server layouts repeat database-backed authentication and the admin role check. Each current protected API repeats authentication at its operation; future APIs must also call `isAuthenticated()` and check resource ownership/role themselves. Proxy alone is not authorization. Layouts are not a substitute for checks next to future private data queries.

## EC2/VPS

Run Next.js and the email worker as separate PM2 processes; keep Nginx in front of Next.js. `ecosystem.config.cjs` defines both processes. Provide environment variables to the web process; the worker loads `.env.local` using its package script.

- Set `APP_ORIGIN` to the exact HTTPS origin and `APP_ENV=production`.
- Run Next.js only on a private/loopback interface. Publish HTTPS via Nginx.
- Set `TRUST_PROXY=true` only when Nginx **overwrites** `X-Real-IP` with the actual peer address and direct access to Next.js is blocked. Otherwise all clients deliberately share a conservative limiter identity.
- Keep Redis/MongoDB private, authenticate Redis, and use TLS for remote database/Redis connections.
- Configure the three server-side Cloudinary credentials. Avatars are public Cloudinary images; no upload directory or local media route is needed. Periodically review failed cleanup logs and orphaned assets.
- Nginx should enforce request body limits and traffic controls. Do not cache private SSR pages or `/api/auth/*` responses. Static media may be cached.
- Use queue Redis persistence and off-server database backups. Monitor queue age, failed deliveries, worker exits, and Redis memory.
- PM2 must allow enough shutdown time for active SMTP work and BullMQ connection cleanup. A worker restart may retry a job; email delivery is not exactly-once.

The Nginx upstream location should include these headers (alongside HTTPS and body/traffic limits):

```nginx
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_pass http://127.0.0.1:3000;
```

Admin profile personal details/photo use the same real profile APIs while keeping the existing editor layout. Workspace title/notification-indicator preferences remain part of the existing local admin UI.

## Validation

```bash
npm test
npm run typecheck
npm run build
npm audit
```

The isolated HTTP integration runner additionally requires a Redis 7/8 executable. It reuses `AUTH_TEST_MONGOD_BIN` when set (optionally set `AUTH_TEST_MONGOD_VERSION` to its exact version), otherwise it downloads a temporary MongoDB binary through `mongodb-memory-server-core`. Normal application installation does not download MongoDB. The runner never sends email: it inspects encrypted jobs in its isolated queue. Cloudinary's SDK upload/delete methods are mocked only in the test child process, so replacement, validation, cache freshness and failure handling are checked without contacting an account or exposing real credentials. Run after building:

```bash
# Set AUTH_TEST_REDIS_BIN to a Redis 7/8 executable, then:
npm run test:auth-integration
```

Cloudinary live upload and deletion were verified with a temporary generated image after configuring the supplied account credentials. Recheck delivery after changing Cloudinary credentials. Live SMTP delivery still needs verification with your configured sending account.

The skill's heuristic audit reports three low review prompts: avatar authentication is explicitly checked by `isAuthenticated()`; logout accepts no user-controlled update fields and verifies origin/session; resend is intentionally public with destination/IP limits and an unverified-account filter. These prompts were manually reviewed. The audit is not a security guarantee.
