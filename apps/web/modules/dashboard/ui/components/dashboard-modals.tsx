"use client";

import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/env";
import { ProfileDialog } from "@/modules/auth/ui/components/profile-dialog";
import { IngestModal } from "@/modules/ingest/ui/components/ingest-modal";
import { useWorkspace } from "@/modules/workspace/ui/context/workspace-context";

export function DashboardModals() {
  const router = useRouter();
  const {
    user,
    playlistVideos,
    isIngestModalOpen,
    setIsIngestModalOpen,
    isProfileOpen,
    setIsProfileOpen,
    playlistCount,
    totalChunks,
    handleIngestionSuccess,
    handleSignOut,
  } = useWorkspace();

  return (
    <>
      <IngestModal
        isOpen={isIngestModalOpen}
        onClose={() => setIsIngestModalOpen(false)}
        apiBaseUrl={API_BASE_URL}
        onIngestSuccess={handleIngestionSuccess}
      />

      <ProfileDialog
        open={isProfileOpen}
        onOpenChange={setIsProfileOpen}
        userName={user.name}
        userEmail={user.email}
        videoCount={playlistVideos.length}
        playlistCount={playlistCount}
        totalChunks={totalChunks}
        onOpenSettings={() => router.push("/settings")}
        onSignOut={() => void handleSignOut()}
      />
    </>
  );
}

export default DashboardModals;
