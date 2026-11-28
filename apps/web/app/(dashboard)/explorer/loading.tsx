import { Skeleton } from "@repo/ui";

export default function ExplorerLoading() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-28" />
      <Skeleton className="h-96" />
    </div>
  );
}
