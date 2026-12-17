export function SkeletonBlock({ height = 16, width = '100%', className = '' }) {
  return <div className={`skeleton ${className}`} style={{ height, width }} />;
}

// Page-level placeholder shown until the first tick arrives.
export default function LoadingSkeleton({ cards = 4, charts = 2 }) {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="card p-3.5 flex flex-col gap-3">
            <SkeletonBlock height={10} width="55%" />
            <SkeletonBlock height={22} width="40%" />
            <SkeletonBlock height={20} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {Array.from({ length: charts }).map((_, i) => (
          <div key={i} className="card p-4 flex flex-col gap-3">
            <SkeletonBlock height={12} width="30%" />
            <SkeletonBlock height={200} />
          </div>
        ))}
      </div>
    </div>
  );
}
