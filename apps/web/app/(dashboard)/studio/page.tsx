import { requireServerSession } from "@/modules/auth/server/actions";
import StudioPageView from "@/modules/studio/ui/views/studio-page-view";

export default async function StudioPage(props: {
  searchParams: Promise<{ videoId?: string; t?: string; scope?: string }>;
}) {
  await requireServerSession();
  const searchParams = await props.searchParams;

  return (
    <StudioPageView
      initialVideoId={searchParams.videoId}
      initialTime={searchParams.t}
      initialScope={searchParams.scope}
    />
  );
}
