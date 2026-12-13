import { LogoBadge } from "@/components/brand/Logo";

import { Skeleton } from "@/components/ui/skeleton";

export function LoadingBubble() {
  return (
    <div className="flex gap-3 animate-fade-in">
      <LogoBadge size="sm" />
      <div className="flex-1 space-y-2 rounded-2xl rounded-tl-sm border border-border bg-card p-4">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  );
}
