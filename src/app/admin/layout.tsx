import type { Metadata } from 'next';
import AdminProvider from '@/components/admin/shell/AdminProvider';
import AdminShell from '@/components/admin/shell/AdminShell';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/backend/utils/auth';
export const metadata: Metadata = {
  title: {
    default: 'Admin overview | AB Collections',
    template: '%s | AB Collections Admin',
  },
  robots: { index: false, follow: false },
};
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await isAuthenticated();
  if (!actor) redirect('/login?next=/admin');
  if (actor.role !== 'admin') redirect('/account');
  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}
