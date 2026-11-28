import { requireServerSession } from "@/modules/auth/server/actions";
import ExplorerPageView from "@/modules/search/ui/views/explorer-page-view";

export default async function ExplorerPage(props: {
  searchParams: Promise<{ q?: string; videoId?: string }>;
}) {
  await requireServerSession();
  const searchParams = await props.searchParams;

  return (
    <ExplorerPageView
      initialQuery={searchParams.q}
      initialVideoId={searchParams.videoId}
    />
  );
}
