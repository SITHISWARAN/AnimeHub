export function AnimeCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 animate-pulse" aria-hidden="true">
      <div className="aspect-[2/3] w-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)]" />
      <div className="space-y-2">
        <div className="h-3 w-24 bg-[var(--bg-subtle)]" />
        <div className="h-4 w-4/5 bg-[var(--bg-subtle)]" />
        <div className="h-3 w-1/2 bg-[var(--bg-subtle)]" />
      </div>
    </div>
  );
}

export function AnimeGridSkeleton({ count = 8 }) {
  return (
    <div
      className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6"
      aria-label="Loading anime catalog"
    >
      {Array.from({ length: count }).map((_, index) => (
        <AnimeCardSkeleton key={index} />
      ))}
    </div>
  );
}
