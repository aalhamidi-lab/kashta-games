import { PlayScreen } from "@/components/play-screen/play-screen";
import { RoomGate } from "@/components/room/room-gate";

export default function PlayRoute() {
  return (
    <RoomGate>
      <PlayScreen />
    </RoomGate>
  );
}
