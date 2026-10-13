export default function Loading() {
  return (
    <div className="space-y-5" aria-label="Loading admin page">
      <div className="h-12 w-2/3 animate-pulse rounded-xl bg-[#f5efe4]" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-[22px] bg-[#f9f5ed]"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-[22px] bg-[#faf7f1]" />
    </div>
  );
}
