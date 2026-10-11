'use client';
import Button from '@/components/ui/Button';
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container py-20 text-center">
      <h1>Let’s try that again.</h1>
      <p className="muted my-5">
        We couldn’t load this page. Your saved essentials are still on this device.
      </p>
      <Button variant="gold" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
