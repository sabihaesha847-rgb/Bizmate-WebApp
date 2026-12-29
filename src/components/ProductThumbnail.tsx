import {useEffect, useState} from 'react';
import {Package} from './Icons';

interface ProductThumbnailProps {
  src?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<ProductThumbnailProps['size']>, string> = {
  sm: 'w-10 h-10 rounded-lg',
  md: 'w-12 h-12 rounded-lg',
  lg: 'w-44 h-44 sm:w-48 sm:h-48 rounded-xl',
};

export function ProductThumbnail({src, alt, size = 'md'}: ProductThumbnailProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImage = Boolean(src) && !failed;
  const dims = SIZE_CLASSES[size];

  return (
    <div
      className={`${dims} shrink-0 overflow-hidden border border-default-border bg-secondary-bg flex items-center justify-center`}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Package
          className={size === 'lg' ? 'w-10 h-10 text-muted-text' : 'w-4 h-4 text-muted-text'}
        />
      )}
    </div>
  );
}
