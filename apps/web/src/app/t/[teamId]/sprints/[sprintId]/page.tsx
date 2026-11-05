import { SprintPage } from '@/features/sprints/components/SprintPage';

export default async function Page({ params }: { params: Promise<{ teamId: string; sprintId: string }> }) {
  const { teamId, sprintId } = await params;
  return <SprintPage teamId={teamId} sprintId={sprintId} />;
}
