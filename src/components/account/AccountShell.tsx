'use client';
import { useAppSelector } from '@/redux/hooks';
import AccountSidebar from './AccountSidebar';
export default function AccountShell({ children }: { children: React.ReactNode }) {
  const ready = useAppSelector((s) => s.ui.hydrated);
  return (
    <div className="container">
      <div className="account-layout">
        <AccountSidebar />
        <div className="min-w-0 pb-4">
          {ready ? children : <div className="py-20 muted text-center">Opening your account…</div>}
        </div>
      </div>
    </div>
  );
}
