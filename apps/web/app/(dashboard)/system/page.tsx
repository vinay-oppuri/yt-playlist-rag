import { requireServerSession } from "@/modules/auth/server/actions";
import SystemPageView from "@/modules/system/ui/views/system-page-view";

export default async function SystemPage() {
  await requireServerSession();
  return <SystemPageView />;
}
