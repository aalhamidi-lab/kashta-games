import { useValue } from "@legendapp/state/react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { RoundControls } from "@/components/play-screen/round-controls";
import { TalkControls } from "@/components/play-screen/talk-controls";
import { useRoom } from "@/hooks/use-room";
import { isTalkDeck, turnOnStage } from "@/modules/game";

export function HostBar() {
  const { state$ } = useRoom();
  const segment = useValue(state$.game.mode);
  const isRating = useValue(() => turnOnStage(state$.game.get())?.phase === "rate");

  if (segment === "idle" || isRating) return null;
  return <View style={styles.bar}>{isTalkDeck(segment) ? <TalkControls /> : <RoundControls segment={segment} />}</View>;
}

const styles = StyleSheet.create((theme, rt) => ({
  bar: {
    gap: theme.space.sm,
    paddingTop: theme.space.md,
    paddingHorizontal: theme.space.lg,
    paddingBottom: rt.insets.bottom + theme.space.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
}));
