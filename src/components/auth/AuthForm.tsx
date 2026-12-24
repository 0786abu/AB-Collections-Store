'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LuArrowRight, LuEye, LuEyeOff, LuMail, LuShoppingBag } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  RegisterUser,
  LoginUser,
  RequestPasswordReset,
  VerifyRegistration,
  ResendRegistrationOtp,
  ResetPassword,
} from '@/redux/actions/authActions';
import Button from '../ui/Button';
type Mode = 'login' | 'register' | 'forgot';
export default function AuthForm({ mode }: { mode: Mode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const loading = useAppSelector(
    (s) =>
      s.auth.userloading ||
      s.auth.registerloading ||
      s.auth.verifyloading ||
      s.auth.passwordloading,
  );
  const resending = useAppSelector((s) => s.auth.resendloading);
  const error = useAppSelector((s) => s.auth.error);
  const [show, setShow] = useState(false);
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [confirmError, setConfirmError] = useState('');
  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);
  async function resendCode() {
    const success =
      mode === 'register'
        ? await dispatch(ResendRegistrationOtp(email))
        : await dispatch(RequestPasswordReset(email));
    if (success) setCooldown(60);
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const password = String(fd.get('password') ?? '');
    setConfirmError('');
    if (sent && mode === 'register') {
      await dispatch(VerifyRegistration(email, String(fd.get('otp')), password, router));
    } else if (sent && mode === 'forgot') {
      if (password !== String(fd.get('confirm'))) {
        setConfirmError('The new passwords must match.');
        return;
      }
      await dispatch(ResetPassword(email, String(fd.get('otp')), password, router));
    } else if (mode === 'register') {
      if (await dispatch(RegisterUser({ name: String(fd.get('name')), email, password }))) {
        form.reset();
        setSent(true);
        setCooldown(60);
      }
    } else if (mode === 'login') await dispatch(LoginUser(email, password, router));
    else if (await dispatch(RequestPasswordReset(email))) {
      setSent(true);
      setCooldown(60);
    }
  }
  return (
    <div className="site-container py-6 sm:py-10">
      <div className="grid md:grid-cols-2 max-w-[950px] mx-auto soft-panel gold-panel overflow-hidden">
        <div className="p-8 sm:p-12 bg-gradient-to-br from-[#faf5eb] to-white flex flex-col justify-center">
          <span className="eyebrow">Your AB Collections</span>
          <h1 className="text-[39px]!">
            Your essentials.
            <br />
            <span className="gold-text">All in one place.</span>
          </h1>
          <p className="muted text-sm my-6!">
            Keep your favourites close, follow your orders and build a setup that fits your
            everyday.
          </p>
          <div className="flex items-center gap-3">
            <span className="icon-button gold-text">
              <LuShoppingBag size={24} />
            </span>
            <p className="text-xs">
              A little upgrade.
              <br />
              <b>A better everyday.</b>
            </p>
          </div>
        </div>
        <div className="p-7 sm:p-10">
          <h2>
            {mode === 'login'
              ? 'Welcome back.'
              : mode === 'register'
                ? 'Make yourself at home.'
                : 'Let’s get you back in.'}
          </h2>
          <p className="muted text-xs">
            {mode === 'login'
              ? 'Sign in to your account.'
              : mode === 'register'
                ? 'Create your account and verify your email.'
                : 'Enter the email you use for your account.'}
          </p>
          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && !sent && (
              <div>
                <label className="field-label" htmlFor="auth-name">
                  Full name
                </label>
                <input
                  id="auth-name"
                  className="field"
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                />
              </div>
            )}
            <div>
              <label className="field-label" htmlFor="auth-email">
                Email address
              </label>
              <input
                id="auth-email"
                className="field"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                readOnly={sent}
                maxLength={254}
              />
            </div>
            {sent && (
              <div>
                <label className="field-label" htmlFor="auth-otp">
                  Verification code
                </label>
                <input
                  id="auth-otp"
                  className="field tracking-[.3em]"
                  name="otp"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="one-time-code"
                  placeholder="6-digit code"
                />
              </div>
            )}
            {(mode !== 'forgot' || sent) && (
              <div>
                <label className="field-label" htmlFor="auth-password">
                  {mode === 'forgot'
                    ? 'New password'
                    : sent
                      ? 'Confirm your signup password'
                      : 'Password'}
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    className="field pr-12!"
                    name="password"
                    type={show ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={72}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder="At least 8 characters"
                  />
                  <button
                    type="button"
                    className="absolute top-4 right-4 muted"
                    aria-label={show ? 'Hide password' : 'Show password'}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <LuEyeOff size={18} /> : <LuEye size={18} />}
                  </button>
                </div>
              </div>
            )}
            {mode === 'forgot' && sent && (
              <div>
                <label className="field-label" htmlFor="auth-confirm">
                  Confirm new password
                </label>
                <input
                  id="auth-confirm"
                  className="field"
                  name="confirm"
                  type="password"
                  minLength={8}
                  maxLength={72}
                  required
                  autoComplete="new-password"
                />
              </div>
            )}
            {mode === 'login' && (
              <div className="text-right">
                <Link href="/forgot-password" className="text-link text-[10px]!">
                  Forgot password?
                </Link>
              </div>
            )}
            {mode === 'register' && !sent && (
              <label className="flex gap-2 text-[10px] muted items-start">
                <input required className="checkbox" type="checkbox" />
                <span>
                  I agree to the{' '}
                  <Link href="/terms" className="gold-text underline">
                    terms
                  </Link>{' '}
                  and{' '}
                  <Link href="/privacy" className="gold-text underline">
                    privacy policy
                  </Link>
                  .
                </span>
              </label>
            )}
            {(error || confirmError) && (
              <p role="alert" className="text-xs text-red-700">
                {confirmError || error}
              </p>
            )}
            <Button variant="gold" type="submit" className="w-full" disabled={loading || resending}>
              {loading
                ? 'One moment…'
                : sent
                  ? mode === 'register'
                    ? 'Verify email'
                    : 'Reset password'
                  : mode === 'login'
                    ? 'Sign in'
                    : mode === 'register'
                      ? 'Create account'
                      : 'Continue'}
              <LuArrowRight />
            </Button>
          </form>
          {sent && (
            <div className="pill tinted mt-4 whitespace-normal! text-xs">
              <LuMail />
              Check your inbox for a 6-digit code. It expires in 10 minutes.
            </div>
          )}
          {sent && (
            <div className="flex flex-wrap gap-4 mt-4 text-xs">
              <button
                type="button"
                className="text-link"
                onClick={resendCode}
                disabled={loading || resending || cooldown > 0}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => setSent(false)}
                disabled={loading || resending}
              >
                Change details
              </button>
            </div>
          )}
          {mode === 'register' && !sent && (
            <button
              type="button"
              className="text-link mt-4"
              disabled={!/^\S+@\S+\.\S+$/.test(email) || loading}
              onClick={() => setSent(true)}
            >
              Already received a code? Verify email
            </button>
          )}
          <div className="text-center mt-5 text-xs muted">
            {mode === 'login' ? (
              <>
                New here?{' '}
                <Link className="gold-text font-bold" href="/register">
                  Create account
                </Link>
              </>
            ) : (
              <Link href="/login" className="gold-text font-bold">
                Back to sign in
              </Link>
            )}
          </div>
          <p className="muted text-[9px]">
            Your session stays signed in for up to 30 days. Never share your password or
            verification code.
          </p>
        </div>
      </div>
    </div>
  );
}
