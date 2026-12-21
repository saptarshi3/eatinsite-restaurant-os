import { useState, type ReactNode } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { cn } from '@/features/qr-ordering/lib/cn';
import { sanitizeImageUrl } from '@/utils/safeUrl';

export type AspectRatioPreset = 'square' | '4/3' | '3/2' | '16/9' | 'auto';

export interface ImageWithPlaceholderProps {
  src?: string | null;
  alt: string;
  aspectRatio?: AspectRatioPreset;
  className?: string;
  imgClassName?: string;
  fallbackIcon?: ReactNode;
  priority?: boolean;
}

const ASPECT_CLASSES: Record<AspectRatioPreset, string> = {
  square: 'aspect-square',
  '4/3': 'aspect-[4/3]',
  '3/2': 'aspect-[3/2]',
  '16/9': 'aspect-video',
  auto: '',
};

export function ImageWithPlaceholder({
  src,
  alt,
  aspectRatio = 'square',
  className,
  imgClassName,
  fallbackIcon,
  priority = false,
}: ImageWithPlaceholderProps) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  const safeSrc = sanitizeImageUrl(src);
  const hasValidSrc = Boolean(safeSrc && !errored);

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-gradient-to-br from-qr-surface-2 via-qr-surface-2 to-qr-canvas',
        ASPECT_CLASSES[aspectRatio],
        className,
      )}
    >
      {/* Subtle neutral placeholder */}
      {(!hasValidSrc || !loaded) && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center text-qr-ink-muted/50"
        >
          {fallbackIcon ?? <UtensilsCrossed className="h-5 w-5 stroke-[1.5]" />}
        </div>
      )}

      {hasValidSrc && (
        <img
          src={safeSrc!}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          className={cn(
            'h-full w-full object-cover transition-opacity duration-300 ease-out',
            loaded ? 'opacity-100' : 'opacity-0',
            imgClassName,
          )}
        />
      )}
    </div>
  );
}
