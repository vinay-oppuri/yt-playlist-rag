"use client";

import { Avatar, AvatarFallback } from "@repo/ui";
import { getInitials } from "@/lib/format";
import { useWorkspace } from "@/modules/workspace/ui/context/workspace-context";

export function DashboardUserProfile() {
  const { user, setIsProfileOpen } = useWorkspace();

  return (
    <button
      type="button"
      onClick={() => setIsProfileOpen(true)}
      aria-label="Open profile"
      title="Open profile"
      className="rounded-full"
    >
      <Avatar className="h-8 w-8 text-[0.74rem]">
        <AvatarFallback>{getInitials(user.name, user.email)}</AvatarFallback>
      </Avatar>
    </button>
  );
}

export default DashboardUserProfile;
