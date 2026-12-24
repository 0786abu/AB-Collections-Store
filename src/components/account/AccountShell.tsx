'use client';
import { useEffect, useState } from 'react';
import { useAppSelector } from '@/redux/hooks';
import AccountSidebar from './AccountSidebar';
export default function AccountShell({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const ready = useAppSelector((s) => s.ui.hydrated);
  const authenticated = useAppSelector((s) => s.auth.authenticated);
  if (!mounted || !ready || !authenticated)
    return <div className="py-20 muted text-center">Verifying your account…</div>;
  return (
    <div className="site-container">
      <div className="account-layout">
        <AccountSidebar />
        <div className="min-w-0 pb-4">
          {ready ? children : <div className="py-20 muted text-center">Opening your account…</div>}
        </div>
      </div>
    </div>
  );
}
