export default function ShopProductSkeleton({ list = false }: { list?: boolean }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading products…</span>
      <div
        aria-hidden="true"
        className={`product-grid motion-safe:animate-pulse ${list ? 'lg:grid-cols-2' : ''}`}
      >
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="min-w-0 overflow-hidden rounded-[22px] border border-[#d9cbb7] bg-white"
          >
            <div className="aspect-[1/1.12] bg-pearl" />
            <div className="space-y-3 p-4">
              <div className="h-3 w-1/3 rounded bg-pearl" />
              <div className="h-5 w-5/6 rounded bg-pearl" />
              <div className="h-3 w-2/3 rounded bg-pearl" />
              <div className="flex items-center justify-between pt-2">
                <div className="h-6 w-1/3 rounded bg-pearl" />
                <div className="size-9 rounded-full bg-pearl" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
