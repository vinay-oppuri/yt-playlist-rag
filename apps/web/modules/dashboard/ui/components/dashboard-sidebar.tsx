"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  LayoutDashboard,
  Play,
  PlaySquare,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import {
  Badge,
  Button,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@repo/ui";
import { DOCS_URL } from "@/lib/env";
import { useWorkspace } from "@/modules/workspace/ui/context/workspace-context";
import { DashboardSidebarFooter } from "./dashboard-sidebar-footer";

export function DashboardSidebar() {
  const pathname = usePathname();
  const { collapsed, setMobileOpen } = useSidebar();
  const { apiStatus, playlistVideos, setIsIngestModalOpen } = useWorkspace();

  const workspaceNav = [
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      badge: playlistVideos.length > 0 ? String(playlistVideos.length) : undefined,
      exact: true,
    },
    {
      name: "Study Studio",
      href: "/studio",
      icon: PlaySquare,
      exact: false,
    },
    {
      name: "Search Explorer",
      href: "/explorer",
      icon: Search,
      exact: false,
    },
  ];

  const systemNav = [
    {
      name: "Settings",
      href: "/settings",
      icon: Settings,
      dot: false,
    },
    {
      name: "System Health",
      href: "/system",
      icon: Activity,
      dot: true,
    },
  ];

  const isHealthy = apiStatus === "online";

  return (
    <Sidebar>
      <SidebarHeader>
        <div
          className={`flex items-center gap-2.5 ${collapsed ? "justify-center" : "justify-between"}`}
        >
          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 items-center gap-2.5 text-left"
            title="YT-RAG Workspace"
          >
            <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <Play size={13} fill="#ffffff" strokeWidth={2} className="translate-x-[1px]" />
            </span>
            <span className="ui-sidebar-hide-collapsed min-w-0">
              <span className="block text-[0.95rem] font-bold tracking-tight text-foreground">
                YT-RAG
              </span>
              <span className="mt-px block text-[0.7rem] text-dim">
                Study Workspace
              </span>
            </span>
          </Link>

          {!collapsed && (
            <Badge variant="default" className="ui-sidebar-hide-collapsed">
              v2
            </Badge>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <div className="px-0.5">
          <Button
            variant="default"
            size={collapsed ? "icon" : "default"}
            onClick={() => {
              setMobileOpen(false);
              setIsIngestModalOpen(true);
            }}
            className="w-full justify-center"
            title="Ingest YouTube Video or Playlist"
          >
            <Plus size={16} />
            <span className="ui-sidebar-hide-collapsed">Ingest URL</span>
          </Button>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarMenu>
            {workspaceNav.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={active}>
                    <Link href={item.href} title={item.name}>
                      <span className="inline-flex shrink-0">
                        <Icon size={17} />
                      </span>
                      <span className="ui-sidebar-hide-collapsed flex-1 truncate">
                        {item.name}
                      </span>
                      {item.badge && (
                        <Badge
                          variant="secondary"
                          className="ui-sidebar-hide-collapsed px-1.5 py-0.5 text-[0.68rem]"
                        >
                          {item.badge}
                        </Badge>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Configuration</SidebarGroupLabel>
          <SidebarMenu>
            {systemNav.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={active}>
                    <Link href={item.href} title={item.name}>
                      <span className="inline-flex shrink-0">
                        <Icon size={17} />
                      </span>
                      <span className="ui-sidebar-hide-collapsed flex-1 truncate">
                        {item.name}
                      </span>
                      {item.dot && (
                        <span
                          className={`ui-sidebar-hide-collapsed h-[7px] w-[7px] shrink-0 rounded-full ${
                            isHealthy ? "bg-emerald-500" : "bg-amber-500"
                          }`}
                          title={isHealthy ? "API connected" : "Checking API"}
                        />
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Resources</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <a
                href={DOCS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="ui-sidebar-menu-btn"
                title="Documentation & API Reference"
              >
                <span className="inline-flex shrink-0">
                  <BookOpen size={17} />
                </span>
                <span className="ui-sidebar-hide-collapsed flex-1">
                  Docs &amp; API
                </span>
              </a>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <DashboardSidebarFooter />
    </Sidebar>
  );
}

export default DashboardSidebar;
