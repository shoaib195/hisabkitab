import { Skeleton } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <div className="space-y-5 sm:space-y-6" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-4 w-36 rounded-full" />
        <Skeleton className="h-8 w-64 max-w-full rounded-xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-3xl bg-navy-gradient opacity-60 lg:col-span-7" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-80 rounded-2xl lg:col-span-7" />
        <Skeleton className="h-80 rounded-2xl lg:col-span-5" />
      </div>
    </div>
  );
}
