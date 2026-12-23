import { useValue } from "@legendapp/state/react";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";

const ENTER = FadeInUp.duration(250);
const EXIT = FadeOutUp.duration(200);

export function Notice() {
  const { state$ } = useRoom();
  const notice = useValue(state$.notice);

  if (notice === null) return null;

  return (
    <Animated.View key={notice} entering={ENTER} exiting={EXIT} accessibilityLiveRegion="polite" style={styles.notice}>
      <Text variant="label" weight="bold" tone="inverted" style={styles.words}>
        {notice}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create(theme => ({
  notice: {
    position: "absolute",
    top: theme.space.sm,
    start: theme.space.lg,
    end: theme.space.lg,
    padding: theme.space.md,
    borderRadius: theme.radius.md,
    borderCurve: theme.curve,
    backgroundColor: theme.colors.highlight,
    pointerEvents: "none",
  },
  words: { textAlign: "center" },
}));
