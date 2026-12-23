import { useValue } from "@legendapp/state/react";
import { StyleSheet } from "react-native-unistyles";

import { StageHeader } from "@/components/play-screen/stage-header";
import { TalkTurnView } from "@/components/play-screen/talk-turn-view";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";
import { turnOnStage, type TalkDeck } from "@/modules/game";
import { SEGMENT_NAME } from "@/utils/segment-copy";

interface Props {
  deck: TalkDeck;
}

export function TalkStage({ deck }: Props) {
  const { host, state$ } = useRoom();
  const turn = useValue(() => turnOnStage(state$.game.get()));

  if (turn !== null) return <TalkTurnView key={turn.tid} turn={turn} />;
  return (
    <>
      <StageHeader label={SEGMENT_NAME[deck]} />
      <Text variant="title" style={styles.words}>
        {host === null ? "انتظروا السحب..." : "اضغط «اسحب للي بعده» تحت"}
      </Text>
    </>
  );
}

const styles = StyleSheet.create(theme => ({
  words: { textAlign: "center", paddingVertical: theme.space.lg },
}));
