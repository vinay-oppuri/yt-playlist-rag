import { requireServerSession } from "@/modules/auth/server/actions";
import DashboardPageView from "@/modules/dashboard/ui/views/dashboard-page-view";

export default async function DashboardPage() {
  await requireServerSession();
  return <DashboardPageView />;
}
