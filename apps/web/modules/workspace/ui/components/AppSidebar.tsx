"use client";

import React from "react";
import {
  Activity,
  BookOpen,
  ChevronsUpDown,
  LayoutDashboard,
  LogOut,
  Moon,
  PlaySquare,
  Plus,
  Search,
  Settings,
  Sun,
  User as UserIcon,
} from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Separator,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@repo/ui";
import { DOCS_URL } from "@/lib/env";
import { useAppTheme } from "./ThemeToggle";

export type AppTab = "dashboard" | "studio" | "explorer" | "settings" | "system";

interface AppSidebarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenIngest: () => void;
  onOpenProfile: () => void;
  onSignOut: () => void;
  userName?: string | null;
  userEmail: string;
  videoCount: number;
  isHealthy: boolean;
}

function getInitials(name?: string | null, email?: string): string {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AppSidebar({
  activeTab,
  onSelectTab,
  onOpenIngest,
  onOpenProfile,
  onSignOut,
  userName,
  userEmail,
  videoCount,
  isHealthy,
}: AppSidebarProps) {
  const { collapsed, setMobileOpen } = useSidebar();
  const { theme, toggleTheme } = useAppTheme();

  const workspaceNav: { id: AppTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: <LayoutDashboard size={17} />,
      badge: videoCount > 0 ? String(videoCount) : undefined,
    },
    {
      id: "studio",
      label: "Study Studio",
      icon: <PlaySquare size={17} />,
    },
    {
      id: "explorer",
      label: "Search Explorer",
      icon: <Search size={17} />,
    },
  ];

  const systemNav: { id: AppTab; label: string; icon: React.ReactNode; dot?: boolean }[] = [
    {
      id: "settings",
      label: "Settings",
      icon: <Settings size={17} />,
    },
    {
      id: "system",
      label: "System Health",
      icon: <Activity size={17} />,
      dot: true,
    },
  ];

  return (
    <Sidebar>
      <SidebarHeader>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            gap: "0.65rem",
          }}
        >
          <button
            type="button"
            onClick={() => onSelectTab("dashboard")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.65rem",
              minWidth: 0,
              textAlign: "left",
            }}
            title="YT-RAG Workspace"
          >
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: "var(--accent-soft)",
                border: "1px solid var(--accent-border)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                color: "var(--accent-yt)",
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"
                  fill="var(--accent-yt)"
                />
                <polygon points="10 15 15 12 10 9" fill="#ffffff" />
              </svg>
            </span>
            <span className="ui-sidebar-hide-collapsed" style={{ minWidth: 0 }}>
              <span
                style={{
                  display: "block",
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  letterSpacing: "-0.02em",
                  color: "var(--text-main)",
                }}
              >
                YT-RAG
              </span>
              <span
                style={{
                  display: "block",
                  fontSize: "0.7rem",
                  color: "var(--text-dim)",
                  marginTop: "1px",
                }}
              >
                Study Workspace
              </span>
            </span>
          </button>

          {!collapsed && (
            <Badge variant="default" className="ui-sidebar-hide-collapsed">
              v2
            </Badge>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <div style={{ padding: "0 2px" }}>
          <Button
            variant="default"
            size={collapsed ? "icon" : "default"}
            onClick={() => {
              setMobileOpen(false);
              onOpenIngest();
            }}
            style={{ width: "100%", justifyContent: "center" }}
            title="Ingest YouTube Video or Playlist"
          >
            <Plus size={16} />
            <span className="ui-sidebar-hide-collapsed">Ingest URL</span>
          </Button>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarMenu>
            {workspaceNav.map((item) => (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  isActive={activeTab === item.id}
                  onClick={() => onSelectTab(item.id)}
                  title={item.label}
                >
                  <span style={{ display: "inline-flex", flexShrink: 0 }}>{item.icon}</span>
                  <span
                    className="ui-sidebar-hide-collapsed"
                    style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}
                  >
                    {item.label}
                  </span>
                  {item.badge && (
                    <Badge
                      variant="secondary"
                      className="ui-sidebar-hide-collapsed"
                      style={{ fontSize: "0.68rem", padding: "0.1rem 0.45rem" }}
                    >
                      {item.badge}
                    </Badge>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Configuration</SidebarGroupLabel>
          <SidebarMenu>
            {systemNav.map((item) => (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  isActive={activeTab === item.id}
                  onClick={() => onSelectTab(item.id)}
                  title={item.label}
                >
                  <span style={{ display: "inline-flex", flexShrink: 0 }}>{item.icon}</span>
                  <span
                    className="ui-sidebar-hide-collapsed"
                    style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}
                  >
                    {item.label}
                  </span>
                  {item.dot && (
                    <span
                      className="ui-sidebar-hide-collapsed"
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        background: isHealthy ? "#10b981" : "#f59e0b",
                        flexShrink: 0,
                      }}
                      title={isHealthy ? "API connected" : "Checking API"}
                    />
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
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
                <span style={{ display: "inline-flex", flexShrink: 0 }}>
                  <BookOpen size={17} />
                </span>
                <span className="ui-sidebar-hide-collapsed" style={{ flex: 1 }}>
                  Docs & API
                </span>
              </a>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="ui-sidebar-menu-btn"
              style={{
                padding: collapsed ? "6px" : "8px",
                justifyContent: collapsed ? "center" : "space-between",
                border: "1px solid var(--border-subtle)",
                background: "var(--bg-surface)",
              }}
              aria-label="Open account menu"
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", minWidth: 0 }}>
                <Avatar style={{ width: 30, height: 30, fontSize: "0.72rem" }}>
                  <AvatarFallback>{getInitials(userName, userEmail)}</AvatarFallback>
                </Avatar>
                <div className="ui-sidebar-hide-collapsed" style={{ minWidth: 0, textAlign: "left" }}>
                  <div
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: "var(--text-main)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {userName || userEmail.split("@")[0]}
                  </div>
                  <div
                    style={{
                      fontSize: "0.7rem",
                      color: "var(--text-dim)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {userEmail}
                  </div>
                </div>
              </div>
              <ChevronsUpDown
                size={14}
                className="ui-sidebar-hide-collapsed"
                style={{ color: "var(--text-dim)", flexShrink: 0 }}
              />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent side="top" align="start" style={{ width: 224 }}>
            <DropdownMenuLabel>
              <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: "0.82rem" }}>
                {userName || "Learner"}
              </div>
              <div style={{ fontSize: "0.72rem", fontWeight: 400 }}>{userEmail}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                setMobileOpen(false);
                onOpenProfile();
              }}
            >
              <UserIcon size={14} /> Profile
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                setMobileOpen(false);
                onSelectTab("settings");
              }}
            >
              <Settings size={14} /> Settings
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={toggleTheme}>
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
              {theme === "dark" ? "Light theme" : "Dark theme"}
            </DropdownMenuItem>
            <Separator style={{ margin: "4px 0" }} />
            <DropdownMenuItem destructive onSelect={onSignOut}>
              <LogOut size={14} /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
