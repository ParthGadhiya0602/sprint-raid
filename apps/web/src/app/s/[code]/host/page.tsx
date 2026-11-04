import { HostRoomPage } from '@/features/host/components/HostRoomPage';

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <HostRoomPage code={code.toUpperCase()} />;
}
