import { useState } from 'react';
import { Package } from 'lucide-react';

function resolveProductImageSrc(src, slug) {
  if (typeof src === 'string' && src.startsWith('/src/assets/images/') && slug) {
    return `/images/merch/${slug}.jpg`;
  }
  return src || (slug ? `/images/merch/${slug}.jpg` : '');
}

function getLocalMerchWebpSrc(resolvedSrc) {
  if (typeof resolvedSrc === 'string' && /^\/images\/merch\/[^?#]+\.jpg$/i.test(resolvedSrc)) {
    return resolvedSrc.replace(/\.jpg$/i, '.webp');
  }
  return null;
}

export function ProductImage({
  src,
  slug,
  alt,
  title,
  aspectClass = 'aspect-[4/3]',
  priority = false,
  imgClassName = '',
}) {
  const resolvedSrc = resolveProductImageSrc(src, slug);
  const webpSrc = getLocalMerchWebpSrc(resolvedSrc);
  const [failedSrc, setFailedSrc] = useState(null);
  const showFallback = !resolvedSrc || failedSrc === resolvedSrc;

  return (
    <div
      className={`relative w-full overflow-hidden bg-[var(--bg-subtle)] ${aspectClass}`}
    >
      {showFallback ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-[var(--text-muted)]">
          <Package className="h-6 w-6" aria-hidden="true" />
          <span className="line-clamp-2 max-w-[200px] text-xs font-medium">
            {title || 'Merchandise preview'}
          </span>
        </div>
      ) : webpSrc ? (
        <picture className="block h-full w-full">
          <source srcSet={webpSrc} type="image/webp" />
          <img
            src={resolvedSrc}
            alt={alt || title || 'AnimeHub merchandise item'}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            onError={() => setFailedSrc(resolvedSrc)}
            className={`h-full w-full object-cover ${imgClassName}`}
          />
        </picture>
      ) : (
        <img
          src={resolvedSrc}
          alt={alt || title || 'AnimeHub merchandise item'}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onError={() => setFailedSrc(resolvedSrc)}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      )}
    </div>
  );
}

