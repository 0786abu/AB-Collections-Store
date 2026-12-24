import EmptyState from '@/components/ui/EmptyState';
export default function NotFound() {
  return (
    <div className="site-container py-10">
      <EmptyState
        title="A little detour."
        message="This page isn’t in the collection. Let’s find your next everyday essential."
        href="/"
        label="Back to home"
      />
    </div>
  );
}
