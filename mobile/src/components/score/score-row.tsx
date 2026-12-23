import { View } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";
import { arabicNumber } from "@/utils/arabic-number";
import { SETTLE } from "@/utils/motion";

interface Props {
  name: string;
  points: number;
  best: number;
  badge?: string;
}

export function ScoreRow({ name, points, best, badge }: Props) {
  const share = best > 0 ? Math.max(0, points) / best : 0;
  const isFirst = share === 1;
  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: withTiming(share, SETTLE) }] }));

  return (
    <View accessible style={styles.row}>
      <Animated.View style={[styles.fill(isFirst), fillStyle]} />
      {badge === undefined ? null : <Text weight="bold">{badge}</Text>}
      <Text weight="bold" numberOfLines={1} style={styles.name}>
        {name}
      </Text>
      <Text variant="heading" tone="highlight">
        {arabicNumber(points)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.md,
    minHeight: theme.size.control,
    paddingHorizontal: theme.space.md,
    overflow: "hidden",
    borderRadius: theme.radius.md,
    borderCurve: theme.curve,
    backgroundColor: theme.colors.surfaceRaised,
  },
  fill: (isFirst: boolean) => ({
    ...StyleSheet.absoluteFillObject,
    transformOrigin: rt.rtl ? "right" : "left",
    opacity: 0.22,
    backgroundColor: isFirst ? theme.colors.highlight : theme.colors.accent,
  }),
  name: { flex: 1, textAlign: "start" },
}));
