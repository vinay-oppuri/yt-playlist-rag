import { Skeleton } from "@repo/ui";

export default function StudioLoading() {
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-96" />
        <Skeleton className="h-44" />
      </div>
      <Skeleton className="h-[600px]" />
    </div>
  );
}
