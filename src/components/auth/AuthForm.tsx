'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LuArrowRight, LuEye, LuEyeOff, LuMail, LuShoppingBag } from 'react-icons/lu';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { RegisterUser, LoginUser, RequestPasswordReset } from '@/redux/actions/authActions';
import Button from '../ui/Button';
type Mode = 'login' | 'register' | 'forgot';
export default function AuthForm({ mode }: { mode: Mode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const loading = useAppSelector((s) => s.auth.userloading || s.auth.registerloading);
  const [show, setShow] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get('email'));
    const password = String(fd.get('password') ?? '');
    if (mode === 'register')
      await dispatch(
        RegisterUser({ name: String(fd.get('name')), email, password }, () => {}, router),
      );
    else if (mode === 'login') await dispatch(LoginUser(email, password, router));
    else if (await dispatch(RequestPasswordReset(email))) setSent(true);
  }
  return (
    <div className="container py-6 sm:py-10">
      <div className="grid md:grid-cols-2 max-w-[950px] mx-auto soft-panel gold-panel overflow-hidden">
        <div className="p-8 sm:p-12 bg-gradient-to-br from-[#faf5eb] to-white flex flex-col justify-center">
          <span className="eyebrow">Your AB Collections</span>
          <h1 className="text-[39px]!">
            Your essentials.
            <br />
            <span className="gold-text">All in one place.</span>
          </h1>
          <p className="muted text-sm mt-5 mb-8">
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
          <p className="muted text-xs mt-2 mb-6">
            {mode === 'login'
              ? 'Open your local account.'
              : mode === 'register'
                ? 'Create a local account for your everyday essentials.'
                : 'Enter the email you use for your account.'}
          </p>
          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="field-label" htmlFor="auth-name">
                  Full name
                </label>
                <input id="auth-name" className="field" name="name" required autoComplete="name" />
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
              />
            </div>
            {mode !== 'forgot' && (
              <div>
                <label className="field-label" htmlFor="auth-password">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    className="field pr-12!"
                    name="password"
                    type={show ? 'text' : 'password'}
                    required
                    minLength={8}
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
            {mode === 'login' && (
              <div className="text-right">
                <Link href="/forgot-password" className="text-link text-[10px]!">
                  Forgot password?
                </Link>
              </div>
            )}
            {mode === 'register' && (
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
            <Button variant="gold" type="submit" className="w-full" disabled={loading}>
              {loading
                ? 'One moment…'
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
              Your email is saved for recovery. This local demo does not send emails.
            </div>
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
          <p className="muted text-[9px] mt-5">Local demo account. Passwords are not stored.</p>
        </div>
      </div>
    </div>
  );
}
