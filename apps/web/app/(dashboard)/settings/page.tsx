import { requireServerSession } from "@/modules/auth/server/actions";
import SettingsPageView from "@/modules/settings/ui/views/settings-page-view";

export default async function SettingsPage() {
  await requireServerSession();
  return <SettingsPageView />;
}
