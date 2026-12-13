import { useState } from 'react';
import { Film } from 'lucide-react';

export function AnimePoster({
  src,
  alt,
  title,
  aspectClass = 'aspect-[2/3]',
  priority = false,
  className = '',
  imgClassName = '',
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div
      className={`relative overflow-hidden bg-[var(--bg-subtle)] ${aspectClass} ${className}`}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt || title || 'Anime poster'}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className={`h-full w-full object-cover object-center ${imgClassName}`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-5 text-center">
          <Film className="h-6 w-6 text-[var(--text-muted)]" aria-hidden="true" />
          <p className="font-display text-sm font-medium text-[var(--text-secondary)] line-clamp-3">
            {title || 'Artwork unavailable'}
          </p>
        </div>
      )}
    </div>
  );
}
