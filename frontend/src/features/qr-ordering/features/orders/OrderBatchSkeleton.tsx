import { Skeleton } from '@/features/qr-ordering/components/ui/Skeleton';

export function OrderBatchSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="space-y-4 rounded-qr-card border border-qr-hairline bg-qr-surface p-4 shadow-qr-card"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-3.5 w-20" />
        </div>
        <Skeleton className="h-6 w-24" rounded="full" />
      </div>

      {/* 5-step Timeline */}
      <div className="grid grid-cols-5 gap-2 pt-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <Skeleton className="h-7 w-7" rounded="full" />
            <Skeleton className="h-2.5 w-10" />
          </div>
        ))}
      </div>

      {/* Item rows */}
      <div className="space-y-3 border-y border-qr-hairline py-3">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-4 w-14" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-14" />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-0.5">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-5 w-20" />
        </div>
        <Skeleton className="h-10 w-28" rounded="control" />
      </div>
    </div>
  );
}
