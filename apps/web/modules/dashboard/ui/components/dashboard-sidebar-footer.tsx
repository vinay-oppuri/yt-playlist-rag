"use client";

import { useRouter } from "next/navigation";
import {
  ChevronsUpDown,
  LogOut,
  Moon,
  Settings,
  Sun,
  User as UserIcon,
} from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Separator,
  SidebarFooter,
  useSidebar,
} from "@repo/ui";
import { getInitials } from "@/lib/format";
import { useAppTheme } from "@/modules/workspace/ui/components/theme-toggle";
import { useWorkspace } from "@/modules/workspace/ui/context/workspace-context";

export function DashboardSidebarFooter() {
  const router = useRouter();
  const { collapsed, setMobileOpen } = useSidebar();
  const { theme, toggleTheme } = useAppTheme();
  const { user, setIsProfileOpen, handleSignOut } = useWorkspace();

  return (
    <SidebarFooter>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={`ui-sidebar-menu-btn border border-border bg-surface ${
              collapsed ? "justify-center p-1.5" : "justify-between p-2"
            }`}
            aria-label="Open account menu"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar className="h-[30px] w-[30px] text-[0.72rem]">
                <AvatarFallback>{getInitials(user.name, user.email)}</AvatarFallback>
              </Avatar>
              <div className="ui-sidebar-hide-collapsed min-w-0 text-left">
                <div className="truncate text-[0.8rem] font-semibold text-foreground">
                  {user.name || user.email.split("@")[0]}
                </div>
                <div className="truncate text-[0.7rem] text-dim">{user.email}</div>
              </div>
            </div>
            <ChevronsUpDown
              size={14}
              className="ui-sidebar-hide-collapsed shrink-0 text-dim"
            />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent side="top" align="start" className="w-56">
          <DropdownMenuLabel>
            <div className="text-[0.82rem] font-semibold text-foreground">
              {user.name || "Learner"}
            </div>
            <div className="text-[0.72rem] font-normal">{user.email}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => {
              setMobileOpen(false);
              setIsProfileOpen(true);
            }}
          >
            <UserIcon size={14} /> Profile
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              setMobileOpen(false);
              router.push("/settings");
            }}
          >
            <Settings size={14} /> Settings
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={toggleTheme}>
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            {theme === "dark" ? "Light theme" : "Dark theme"}
          </DropdownMenuItem>
          <Separator className="my-1" />
          <DropdownMenuItem destructive onSelect={() => void handleSignOut()}>
            <LogOut size={14} /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarFooter>
  );
}
