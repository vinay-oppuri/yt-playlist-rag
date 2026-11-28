"use client";

import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge, Button, SidebarTrigger } from "@repo/ui";
import { ThemeToggle } from "@/modules/workspace/ui/components/theme-toggle";
import { useWorkspace } from "@/modules/workspace/ui/context/workspace-context";
import { DashboardUserProfile } from "./dashboard-user-profile";

const ROUTE_LABELS: { prefix: string; exact?: boolean; title: string; subtitle: string }[] = [
  { prefix: "/dashboard", exact: true, title: "Library Dashboard", subtitle: "Playlists, indexed videos & jobs" },
  { prefix: "/studio", title: "Study Studio", subtitle: "Player & timestamp-grounded Q&A" },
  { prefix: "/explorer", title: "Search Explorer", subtitle: "Hybrid transcript vector search" },
  { prefix: "/settings", title: "Workspace Settings", subtitle: "Theme, retrieval & linked library" },
  { prefix: "/system", title: "System Health", subtitle: "API, Qdrant & reranker diagnostics" },
];

export function DashboardNavbar() {
  const pathname = usePathname();
  const { apiStatus, setIsIngestModalOpen } = useWorkspace();

  const activeMeta =
    ROUTE_LABELS.find((item) =>
      item.exact
        ? pathname === item.prefix
        : pathname === item.prefix || pathname.startsWith(`${item.prefix}/`),
    ) || ROUTE_LABELS[0]!;

  return (
    <header className="sticky top-0 z-30 flex h-[58px] items-center justify-between gap-4 border-b border-border bg-[var(--surface-topbar)] px-5 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-3">
        <SidebarTrigger />
        <div className="min-w-0">
          <div className="truncate text-[0.95rem] font-bold leading-tight text-foreground">
            {activeMeta.title}
          </div>
          <div className="truncate text-[0.72rem] text-dim">{activeMeta.subtitle}</div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Badge
          variant={
            apiStatus === "online"
              ? "success"
              : apiStatus === "offline"
                ? "destructive"
                : "warning"
          }
        >
          <span className="h-[7px] w-[7px] rounded-full bg-current" />
          {apiStatus === "online"
            ? "API Ready"
            : apiStatus === "offline"
              ? "API Offline"
              : "Checking API"}
        </Badge>

        <ThemeToggle />

        <Button size="sm" onClick={() => setIsIngestModalOpen(true)}>
          <Plus size={14} /> Ingest
        </Button>

        <DashboardUserProfile />
      </div>
    </header>
  );
}

export default DashboardNavbar;
