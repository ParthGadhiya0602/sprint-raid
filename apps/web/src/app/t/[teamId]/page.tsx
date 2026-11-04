import { FacilitatorSetupPage } from '@/features/setup/components/FacilitatorSetupPage';

export default async function Page({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  return <FacilitatorSetupPage teamId={teamId} />;
}
