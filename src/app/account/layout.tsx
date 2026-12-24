import AccountShell from '@/components/account/AccountShell';
import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/backend/utils/auth';
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAuthenticated())) redirect('/login');
  return <AccountShell>{children}</AccountShell>;
}
