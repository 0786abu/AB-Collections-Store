export function HomeProductsSkeleton({ label }: { label: string }) {
  return (
    <section className="site-container section" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="mb-3 h-3 w-24 rounded bg-pearl" />
        <div className="mb-7 h-9 w-2/3 rounded-lg bg-pearl sm:w-1/3" />
        <div className="product-grid">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="overflow-hidden rounded-[22px] border border-[#eee7db] p-3">
              <div className="aspect-square rounded-2xl bg-pearl" />
              <div className="mt-4 h-5 w-4/5 rounded bg-pearl" />
              <div className="mt-3 h-3 w-2/3 rounded bg-pearl" />
              <div className="mt-5 h-7 w-1/2 rounded bg-[#eee3d1]" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PremiumProductsSkeleton() {
  return (
    <section className="site-container section" role="status" aria-busy="true">
      <span className="sr-only">Loading premium products…</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="mb-3 h-3 w-24 rounded bg-pearl" />
        <div className="mb-7 h-9 w-2/3 rounded-lg bg-pearl sm:w-1/3" />
        <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className="min-h-[470px] rounded-[28px] bg-[#e7e0d5] p-7">
            <div className="h-4 w-24 rounded bg-white/60" />
            <div className="mt-24 h-12 w-3/4 rounded bg-white/60" />
            <div className="mt-4 h-12 w-2/3 rounded bg-white/60" />
            <div className="mt-20 h-10 w-32 rounded-full bg-[#d9c5a3]" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {[1, 2, 3].map((item) => (
              <div key={item} className="min-h-[170px] space-y-4 rounded-[26px] bg-pearl p-6">
                <div className="h-3 w-1/3 rounded bg-white" />
                <div className="h-6 w-2/3 rounded bg-white" />
                <div className="h-5 w-1/4 rounded bg-[#eee3d1]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
