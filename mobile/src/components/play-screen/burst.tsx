import { useEffect, useState } from "react";
import { View } from "react-native";
import { Easing, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

import { BurstPiece } from "@/components/play-screen/burst-piece";

const PIECES = 18;
const SYMBOLS = ["🎉", "✨", "⭐", "🎊"];
const FALL = { duration: 2200, easing: Easing.linear };

const scatter = () =>
  Array.from({ length: PIECES }, (_, id) => ({
    id,
    symbol: SYMBOLS[id % SYMBOLS.length] ?? "✨",
    across: Math.random() * 100,
    lag: Math.random() * 0.4,
  }));

export function Burst() {
  const isStill = useReducedMotion();
  const [pieces] = useState(scatter);
  const fall = useSharedValue(0);

  useEffect(() => {
    fall.set(withTiming(1, FALL));
  }, [fall]);

  if (isStill) return null;

  return (
    <View aria-hidden style={styles.burst}>
      {pieces.map(({ id, symbol, across, lag }) => (
        <BurstPiece key={id} fall={fall} symbol={symbol} across={across} lag={lag} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  burst: { ...StyleSheet.absoluteFillObject, pointerEvents: "none" },
});
