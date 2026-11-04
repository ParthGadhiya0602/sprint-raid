import type { PublicRoomView } from '@sprint-raid/game';
import type { RoomActions } from '@/lib/realtime/use-room';

/** Every player phase screen gets the room, who "me" is and the socket actions. */
export interface PlayerPhaseProps {
  room: PublicRoomView;
  me: string;
  actions: RoomActions;
}
