import { StyleSheet } from "react-native-unistyles";

import { Leader } from "@/components/play-screen/leader";
import { StageHeader } from "@/components/play-screen/stage-header";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";
import type { Segment } from "@/modules/game";
import { SEGMENT_NAME } from "@/utils/segment-copy";

interface Props {
  segment: Segment;
  isOver: boolean;
}

export function RoundCurtain({ segment, isOver }: Props) {
  const { host } = useRoom();
  const waiting = host === null ? "انتظروا المدير يبدأ..." : "اضغط «ابدأ» تحت";

  return (
    <>
      <StageHeader label={SEGMENT_NAME[segment]} />
      <Text variant="title" style={styles.words}>
        {isOver ? "انتهت الفقرة 🎉" : waiting}
      </Text>
      {isOver ? <Leader /> : null}
    </>
  );
}

const styles = StyleSheet.create(theme => ({
  words: { textAlign: "center", paddingVertical: theme.space.lg },
}));
