import { Skeleton } from "@repo/ui";

export default function SettingsLoading() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-24" />
      <Skeleton className="h-80" />
    </div>
  );
}
