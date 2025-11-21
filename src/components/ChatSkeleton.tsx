import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';

export function ChatSkeleton() {
  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar Skeleton */}
      <div className="w-full md:w-80 lg:w-96 border-r">
        <div className="flex flex-col h-full">
          {/* Header Skeleton */}
          <div className="p-4 border-b">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 md:h-12 md:w-12 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24 md:w-32" />
                  <Skeleton className="h-3 w-32 md:w-40" />
                </div>
              </div>
              <div className="flex gap-1 md:gap-2">
                <Skeleton className="h-8 w-8 md:h-10 md:w-10 rounded-full" />
                <Skeleton className="h-8 w-8 md:h-10 md:w-10 rounded-full" />
                <Skeleton className="h-8 w-8 md:h-10 md:w-10 rounded-full" />
              </div>
            </div>
            <Skeleton className="h-9 md:h-10 w-full" />
          </div>
          
          {/* Chat List Skeleton */}
          <ScrollArea className="flex-1">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="p-3 flex items-center gap-3 border-b">
                <Skeleton className="h-10 w-10 md:h-12 md:w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="flex justify-between items-center">
                    <Skeleton className="h-4 w-32 md:w-40" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <Skeleton className="h-3 w-48 md:w-56" />
                </div>
              </div>
            ))}
          </ScrollArea>
        </div>
      </div>

      {/* Main Content Skeleton - Hidden on mobile when no chat selected */}
      <div className="flex-1 hidden md:flex items-center justify-center">
        <div className="text-center space-y-4">
          <Skeleton className="w-24 h-24 rounded-full mx-auto" />
          <Skeleton className="h-6 w-48 mx-auto" />
          <Skeleton className="h-4 w-64 mx-auto" />
        </div>
      </div>
    </div>
  );
}