import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

function Skeleton({ className }: SkeletonProps) {
  return (
    <div className={cn("animate-pulse rounded-xl bg-gray-200/80", className)} />
  );
}

interface LoadingSkeletonProps {
  variant?: "summary-card" | "list-item" | "chart" | "table" | "card";
  count?: number;
  className?: string;
}

export default function LoadingSkeleton({
  variant = "card",
  count = 1,
  className,
}: LoadingSkeletonProps) {
  const renderSkeleton = () => {
    switch (variant) {
      case "summary-card":
        return (
          <div className="p-5 rounded-2xl border border-border-custom bg-white flex items-center gap-4 w-full">
            <Skeleton className="w-12 h-12 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-3.5 w-1/2" />
            </div>
          </div>
        );
      case "list-item":
        return (
          <div className="flex items-center justify-between p-4 rounded-xl border border-border-custom bg-white w-full">
            <div className="flex items-center gap-3.5 flex-1">
              <Skeleton className="w-10.5 h-10.5 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            </div>
            <div className="space-y-1.5 flex flex-col items-end">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-3 w-12" />
            </div>
          </div>
        );
      case "chart":
        return (
          <div className="p-5 rounded-2xl border border-border-custom bg-white w-full flex flex-col justify-between h-[300px]">
            <div className="space-y-2">
              <Skeleton className="h-5 w-1/4" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <div className="flex items-end gap-3 h-48 px-4">
              <Skeleton className="h-24 flex-1" />
              <Skeleton className="h-36 flex-1" />
              <Skeleton className="h-16 flex-1" />
              <Skeleton className="h-44 flex-1" />
              <Skeleton className="h-28 flex-1" />
              <Skeleton className="h-40 flex-1" />
            </div>
            <div className="flex justify-between px-2 pt-2 border-t border-border-custom">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-3 w-10" />
            </div>
          </div>
        );
      case "table":
        return (
          <div className="border border-border-custom rounded-2xl bg-white overflow-hidden w-full">
            <div className="bg-background/50 p-4 border-b border-border-custom flex gap-4">
              <Skeleton className="h-4 w-1/6" />
              <Skeleton className="h-4 w-1/6" />
              <Skeleton className="h-4 w-1/6" />
              <Skeleton className="h-4 w-1/6" />
              <Skeleton className="h-4 w-1/6" />
            </div>
            <div className="divide-y divide-border-custom">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="p-4 flex gap-4">
                  <Skeleton className="h-4 w-1/6" />
                  <Skeleton className="h-4 w-1/6" />
                  <Skeleton className="h-4 w-1/6" />
                  <Skeleton className="h-4 w-1/6" />
                  <Skeleton className="h-4 w-1/6" />
                </div>
              ))}
            </div>
          </div>
        );
      case "card":
      default:
        return (
          <div className="p-5 rounded-2xl border border-border-custom bg-white space-y-4 w-full">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-5/6" />
            <div className="pt-2 flex justify-between">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-8 w-20" />
            </div>
          </div>
        );
    }
  };

  return (
    <div className={cn("grid gap-4 w-full", className)}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="w-full flex">
          {renderSkeleton()}
        </div>
      ))}
    </div>
  );
}
export { Skeleton };
