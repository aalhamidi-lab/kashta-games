import { useValue } from "@legendapp/state/react";
import { ActivityIndicator, View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";

import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";

const ThemedSpinner = withUnistyles(ActivityIndicator, theme => ({ color: theme.colors.highlight }));

export function OpeningRoom() {
  const { state$ } = useRoom();
  const isUnreachable = useValue(() => state$.link.get() === "unreachable");

  return (
    <View style={styles.wait}>
      <ThemedSpinner size="large" />
      <Text tone="muted" accessibilityLiveRegion="polite" style={styles.words}>
        {isUnreachable ? "ما قدرنا نوصل للعبة. تأكد من النت، وبنحاول من جديد لحالنا." : "يتصل باللعبة..."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  wait: {
    flex: 1,
    gap: theme.space.lg,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.space.xl,
    backgroundColor: theme.colors.background,
  },
  words: { textAlign: "center" },
}));
