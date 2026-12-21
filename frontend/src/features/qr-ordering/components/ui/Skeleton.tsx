import type { HTMLAttributes } from 'react';
import { cn } from '@/features/qr-ordering/lib/cn';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  rounded?: 'control' | 'card' | 'full' | 'sm';
}

const ROUNDED_MAP = {
  sm: 'rounded-md',
  control: 'rounded-qr-control',
  card: 'rounded-qr-card',
  full: 'rounded-full',
};

export function Skeleton({ className, rounded = 'control', ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('skeleton-shimmer', ROUNDED_MAP[rounded], className)}
      {...props}
    />
  );
}

export function MenuCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex items-start justify-between gap-4 rounded-qr-card border border-qr-hairline bg-qr-surface p-4 shadow-qr-card"
    >
      <div className="flex flex-1 flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-4" rounded="sm" />
          <Skeleton className="h-3.5 w-16" rounded="full" />
        </div>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="mt-1 h-4 w-20" />
      </div>
      <Skeleton className="h-24 w-24 shrink-0" rounded="card" />
    </div>
  );
}

export function ListRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-between gap-3 rounded-qr-card border border-qr-hairline bg-qr-surface px-4 py-3.5"
    >
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 shrink-0" rounded="control" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <Skeleton className="h-5 w-16" />
    </div>
  );
}

export function ReceiptSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="space-y-4 rounded-qr-card border border-qr-hairline bg-qr-surface p-5 shadow-qr-card"
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-6 w-20" rounded="full" />
      </div>
      <div className="space-y-3 border-y border-dashed border-qr-hairline py-4">
        <div className="flex justify-between">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-14" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-14" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-14" />
        </div>
      </div>
      <div className="flex items-center justify-between pt-1">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-6 w-24" />
      </div>
    </div>
  );
}
