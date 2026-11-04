import { PlayerRoomPage } from '@/features/player/components/PlayerRoomPage';

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <PlayerRoomPage code={code.toUpperCase()} />;
}
