import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/backend/utils/auth';

export default async function CheckoutLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAuthenticated())) redirect('/login?next=/checkout');
  return children;
}
