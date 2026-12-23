import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

import { SETTLE } from "@/utils/motion";

type Tone = "accent" | "highlight";

interface Props {
  fraction: number;
  tone?: Tone;
  pace?: "settle" | "second";
}

const SECOND = { duration: 1000, easing: Easing.linear };

export function Meter({ fraction, tone = "accent", pace = "settle" }: Props) {
  const timing = pace === "second" ? SECOND : SETTLE;
  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: withTiming(fraction, timing) }] }));

  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill(tone), fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  track: {
    flex: 1,
    height: theme.size.meter,
    overflow: "hidden",
    borderRadius: theme.radius.pill,
    borderCurve: theme.curve,
    backgroundColor: theme.colors.border,
  },
  fill: (tone: Tone) => ({
    height: "100%",
    borderRadius: theme.radius.pill,
    borderCurve: theme.curve,
    transformOrigin: rt.rtl ? "right" : "left",
    backgroundColor: theme.colors[tone],
  }),
}));
