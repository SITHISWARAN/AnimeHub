export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div
      className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading merchandise catalog"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] animate-pulse"
        >
          <div className="aspect-[4/3] w-full bg-[var(--bg-subtle)]" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-36 bg-[var(--bg-subtle)]" />
            <div className="h-5 w-4/5 bg-[var(--bg-subtle)]" />
            <div className="flex justify-between pt-1">
              <div className="h-5 w-24 bg-[var(--bg-subtle)]" />
              <div className="h-4 w-20 bg-[var(--bg-subtle)]" />
            </div>
            <div className="pt-2">
              <div className="h-10 w-full bg-[var(--bg-subtle)]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
