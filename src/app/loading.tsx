export default function Loading() {
  return (
    <div className="site-container py-10 animate-pulse">
      <div className="h-12 w-3/5 bg-pearl rounded-xl mb-4" />
      <div className="h-5 w-1/3 bg-pearl rounded-lg mb-8" />
      <div className="product-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="soft-panel p-2">
            <div className="aspect-square bg-pearl rounded-xl" />
            <div className="h-4 bg-pearl mt-4 rounded w-3/4" />
            <div className="h-4 bg-pearl my-3 rounded w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
