import { JoinCard } from "@/components/play-screen/join-card";
import { PlayerGuide } from "@/components/play-screen/player-guide";
import { RoomBar } from "@/components/play-screen/room-bar";
import { Scoreboard } from "@/components/play-screen/scoreboard";
import { Stage } from "@/components/play-screen/stage";
import { Notice } from "@/components/room/notice";
import { Screen } from "@/components/ui/screen";

export function PlayerPlay() {
  return (
    <Screen>
      <Screen.Scroll>
        <RoomBar />
        <JoinCard />
        <Stage />
        <PlayerGuide />
        <Scoreboard />
      </Screen.Scroll>
      <Notice />
    </Screen>
  );
}
