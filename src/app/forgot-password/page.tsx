import AuthForm from '@/components/auth/AuthForm';
export const metadata = { title: 'Recover account' };
export default function ForgotPage() {
  return <AuthForm mode="forgot" />;
}
