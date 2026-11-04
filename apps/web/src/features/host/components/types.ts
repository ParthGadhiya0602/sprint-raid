import type { PublicRoomView } from '@sprint-raid/game';
import type { RoomActions } from '@/lib/realtime/use-room';

/** Every host phase screen gets the room, the socket actions and the public join URL. */
export interface HostPhaseProps {
  room: PublicRoomView;
  actions: RoomActions;
  joinUrl: string;
}
