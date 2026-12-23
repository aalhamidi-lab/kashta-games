import { useValue } from "@legendapp/state/react";
import { StyleSheet } from "react-native-unistyles";

import { StageHeader } from "@/components/play-screen/stage-header";
import { TalkPhase } from "@/components/play-screen/talk-phase";
import { TalkTopic } from "@/components/play-screen/talk-topic";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";
import type { TalkTurn } from "@/modules/game";
import { arabicNumber } from "@/utils/arabic-number";
import { SEGMENT_NAME } from "@/utils/segment-copy";

interface Props {
  turn: TalkTurn;
}

export function TalkTurnView({ turn }: Props) {
  const { state$ } = useRoom();
  const lap = useValue(() => Math.floor(turn.no / Math.max(1, state$.game.roster.length)) + 1);

  return (
    <>
      <StageHeader
        label={SEGMENT_NAME[turn.deck]}
        progress={`الدور ${arabicNumber(turn.no + 1)}، الجولة ${arabicNumber(lap)}`}
      />
      <Text variant="title" tone="highlight" accessibilityLiveRegion="polite" style={styles.speaker}>
        {`دور ${turn.name}`}
      </Text>
      <TalkTopic turn={turn} />
      <TalkPhase turn={turn} />
    </>
  );
}

const styles = StyleSheet.create({
  speaker: { textAlign: "center" },
});
