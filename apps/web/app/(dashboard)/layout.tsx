import type { Metadata } from "next";
import { SidebarInset, SidebarProvider } from "@repo/ui";
import { requireServerSession } from "@/modules/auth/server/actions";
import { WorkspaceProvider } from "@/modules/workspace/ui/context/workspace-context";
import DashboardNavbar from "@/modules/dashboard/ui/components/dashboard-navbar";
import DashboardSidebar from "@/modules/dashboard/ui/components/dashboard-sidebar";
import DashboardModals from "@/modules/dashboard/ui/components/dashboard-modals";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireServerSession();

  return (
    <WorkspaceProvider
      user={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
      }}
    >
      <SidebarProvider>
        <DashboardSidebar />
        <SidebarInset>
          <DashboardNavbar />
          <main className="mx-auto w-full max-w-330 max-h-screen overflow-hidden flex-1 px-4 pt-4 pb-7 lg:px-6 lg:pt-6 lg:pb-9">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
      <DashboardModals />
    </WorkspaceProvider>
  );
}
