import { useValue } from "@legendapp/state/react";

import { HostBar } from "@/components/play-screen/host-bar";
import { JoinCard } from "@/components/play-screen/join-card";
import { RoomBar } from "@/components/play-screen/room-bar";
import { Scoreboard } from "@/components/play-screen/scoreboard";
import { SegmentPicker } from "@/components/play-screen/segment-picker";
import { Stage } from "@/components/play-screen/stage";
import { HostGuide } from "@/components/room/host-guide";
import { Notice } from "@/components/room/notice";
import { PointsCard } from "@/components/score/points-card";
import { Screen } from "@/components/ui/screen";
import { useRoom } from "@/hooks/use-room";

export function HostPlay() {
  const { isSolo, state$ } = useRoom();
  const isEmpty = useValue(() => state$.game.roster.length === 0);
  const isWaiting = useValue(() => state$.game.mode.get() === "idle");

  return (
    <Screen>
      <Screen.Scroll>
        <RoomBar />
        {isEmpty && isWaiting ? <HostGuide /> : <Stage />}
        {isSolo && !isEmpty ? <PointsCard /> : null}
        <SegmentPicker />
        <Scoreboard />
        {isSolo ? null : <JoinCard />}
      </Screen.Scroll>
      <HostBar />
      <Notice />
    </Screen>
  );
}
