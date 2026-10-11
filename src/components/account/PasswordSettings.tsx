'use client';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { useState } from 'react';
import { LuLockKeyhole, LuArrowRight } from 'react-icons/lu';
import { ChangePassword } from '@/redux/actions/authActions';
import Button from '../ui/Button';
import Overlay from '../ui/Overlay';
export default function PasswordSettings() {
  const dispatch = useAppDispatch();
  const loading = useAppSelector((s) => s.auth.userloading);
  const [password, setPassword] = useState(false);
  async function change(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (
      await dispatch(
        ChangePassword(
          String(fd.get('current')),
          String(fd.get('password')),
          String(fd.get('confirm')),
        ),
      )
    )
      setPassword(false);
  }
  return (
    <>
      <section className="soft-panel p-5">
        <h3 className="text-lg! flex gap-3">
          <LuLockKeyhole className="gold-text" size={21} />
          Password & security
        </h3>
        <p className="text-xs muted mt-2">Your account details stay with your everyday setup.</p>
        <div className="flex justify-between items-center mt-5">
          <span className="field w-[55%]! tracking-[.3em]">••••••••••</span>
          <button className="text-link text-xs!" onClick={() => setPassword(true)}>
            Change password <LuArrowRight size={13} />
          </button>
        </div>
      </section>
      <Overlay open={password} onClose={() => setPassword(false)} title="Change your password">
        <form onSubmit={change} className="space-y-4">
          {[
            { name: 'current', label: 'Current password' },
            { name: 'password', label: 'New password' },
            { name: 'confirm', label: 'Confirm new password' },
          ].map((f) => (
            <div key={f.name}>
              <label className="field-label" htmlFor={`password-${f.name}`}>
                {f.label}
              </label>
              <input
                type="password"
                className="field"
                id={`password-${f.name}`}
                name={f.name}
                minLength={8}
                required
                autoComplete={f.name === 'current' ? 'current-password' : 'new-password'}
              />
            </div>
          ))}
          <p className="muted text-xs">
            This local demo checks the form and does not store passwords.
          </p>
          <Button type="submit" variant="gold" className="w-full" disabled={loading}>
            Validate password change
          </Button>
        </form>
      </Overlay>
    </>
  );
}
