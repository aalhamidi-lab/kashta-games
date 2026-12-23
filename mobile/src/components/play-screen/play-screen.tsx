import { HostPlay } from "@/components/play-screen/host-play";
import { PlayerPlay } from "@/components/play-screen/player-play";
import { useChime } from "@/hooks/use-chime";
import { useRoom } from "@/hooks/use-room";

export function PlayScreen() {
  const { host } = useRoom();

  useChime();

  return host === null ? <PlayerPlay /> : <HostPlay />;
}
