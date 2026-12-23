import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";

const DROP = 520;

interface Props {
  fall: SharedValue<number>;
  symbol: string;
  across: number;
  lag: number;
}

export function BurstPiece({ fall, symbol, across, lag }: Props) {
  const falling = useAnimatedStyle(() => {
    const progress = Math.max(0, fall.get() - lag) / (1 - lag);
    return {
      opacity: progress === 0 ? 0 : 1 - progress,
      transform: [{ translateY: progress * progress * DROP }, { rotate: `${progress * 540}deg` }],
    };
  });

  return (
    <Animated.View style={[styles.piece(across), falling]}>
      <Text variant="title">{symbol}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  piece: (across: number) => ({ position: "absolute", top: 0, start: `${across}%` }),
});
