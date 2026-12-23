import { GameTitleCard } from "@/components/manage-screen/game-title-card";
import { NewGameCard } from "@/components/manage-screen/new-game-card";
import { PlayersCard } from "@/components/manage-screen/players-card";
import { ResultsCard } from "@/components/manage-screen/results-card";
import { SeatsCard } from "@/components/manage-screen/seats-card";
import { SegmentSettingsCard } from "@/components/manage-screen/segment-settings-card";
import { ShareCard } from "@/components/manage-screen/share-card";
import { HostGuide } from "@/components/room/host-guide";
import { Notice } from "@/components/room/notice";
import { PointsCard } from "@/components/score/points-card";
import { Screen } from "@/components/ui/screen";
import { useRoom } from "@/hooks/use-room";

export function ManageScreen() {
  const { isSolo } = useRoom();

  return (
    <Screen>
      <Screen.Scroll>
        {isSolo ? null : <ShareCard />}
        <PlayersCard />
        <PointsCard />
        <ResultsCard />
        {isSolo ? null : <SeatsCard />}
        <GameTitleCard />
        <SegmentSettingsCard />
        <NewGameCard />
        <HostGuide />
      </Screen.Scroll>
      <Notice />
    </Screen>
  );
}
