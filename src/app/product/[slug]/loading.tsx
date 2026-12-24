export default function ProductLoading() {
  return (
    <div className="site-container" role="status" aria-busy="true">
      <span className="sr-only">Loading product details…</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="flex items-center gap-3 py-4">
          <div className="h-3 w-10 rounded-full bg-pearl" />
          <div className="h-3 w-12 rounded-full bg-pearl" />
          <div className="h-3 w-28 rounded-full bg-pearl sm:w-48" />
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:gap-8">
          <div className="flex flex-col-reverse gap-3 lg:flex-row">
            <div className="grid shrink-0 grid-cols-5 gap-2 lg:flex lg:w-[75px] lg:flex-col">
              {Array.from({ length: 5 }, (_, index) => (
                <div
                  key={index}
                  className={`aspect-square rounded-xl border-2 bg-pearl ${index === 0 ? 'border-[#dcc7a5]' : 'border-white'}`}
                />
              ))}
            </div>
            <div className="relative aspect-square min-w-0 flex-1 overflow-hidden rounded-2xl border border-[#f0e9df] bg-gradient-to-br from-pearl via-[#faf9f6] to-[#eee6d9]">
              <div className="absolute left-1/2 top-1/2 aspect-square w-2/5 -translate-x-1/2 -translate-y-1/2 rounded-[28px] border border-white/80 bg-white/40" />
              <div className="absolute bottom-4 right-4 size-11 rounded-full border border-white bg-white/60" />
            </div>
          </div>

          <div className="space-y-5 pt-2">
            <div className="h-3 w-20 rounded-full bg-[#eee3d1]" />
            <div className="space-y-3">
              <div className="h-8 w-full rounded-lg bg-pearl lg:h-10" />
              <div className="h-8 w-4/5 rounded-lg bg-pearl lg:h-10" />
            </div>
            <div className="flex gap-2">
              {[20, 24, 16].map((width) => (
                <div
                  key={width}
                  className="h-7 rounded-full border border-[#eee7dc] bg-pearl"
                  style={{ width: `${width}%` }}
                />
              ))}
            </div>
            <div className="flex items-center gap-3">
              <div className="h-11 w-2/5 rounded-lg bg-[#eee3d1]" />
              <div className="h-4 w-20 rounded bg-pearl" />
              <div className="h-8 w-14 rounded-full bg-pearl" />
            </div>
            <div className="space-y-3">
              <div className="h-3 w-36 rounded bg-pearl" />
              <div className="h-3 w-full rounded bg-pearl" />
              <div className="h-3 w-full rounded bg-pearl" />
              <div className="h-3 w-3/4 rounded bg-pearl" />
            </div>
            <div className="flex items-center gap-3 pt-1">
              <div className="h-10 w-28 rounded-full border border-[#eee7dc] bg-pearl" />
              <div className="h-3 w-24 rounded bg-pearl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="h-12 rounded-full bg-[#e8d8bc]" />
              <div className="h-12 rounded-full bg-[#e3e2df]" />
            </div>
            <div className="flex gap-2">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-9 flex-1 rounded-full border border-[#eee7dc] bg-pearl"
                />
              ))}
            </div>
            <div className="grid grid-cols-4 gap-3 border-t border-[#ece4d8] pt-5">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="space-y-2">
                  <div className="size-6 rounded-lg bg-[#eee3d1]" />
                  <div className="h-2 w-full rounded bg-pearl" />
                  <div className="h-2 w-2/3 rounded bg-pearl" />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-[24px] border border-[#ece4d8]">
          <div className="grid grid-cols-4 gap-2 border-b border-[#ece4d8] bg-[#f8f5ef] p-3">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className={`h-11 rounded-full ${item === 1 ? 'border border-[#e4d0ae] bg-white' : 'bg-pearl'}`}
              />
            ))}
          </div>
          <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-2 lg:p-8">
            <div className="space-y-4">
              <div className="h-3 w-24 rounded bg-[#eee3d1]" />
              <div className="h-7 w-4/5 rounded-lg bg-pearl" />
              {[1, 2, 3].map((line) => (
                <div key={line} className="h-3 w-full rounded bg-pearl" />
              ))}
            </div>
            <div className="h-48 rounded-2xl bg-pearl" />
          </div>
        </div>
      </div>
    </div>
  );
}
