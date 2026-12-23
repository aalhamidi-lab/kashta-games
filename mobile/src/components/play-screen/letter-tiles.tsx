import { View } from "react-native";
import Animated, { FlipInEasyY, LayoutAnimationConfig } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";
import { arabicNumber } from "@/utils/arabic-number";

const TURN_OVER = FlipInEasyY.duration(300);

type Look = "hidden" | "shown" | "solved";

interface Props {
  shape: string[];
  letters: Record<string, string>;
  isSolved: boolean;
}

const wordsIn = (shape: string[]) => {
  const words: number[][] = [[]];
  shape.forEach((slot, index) => {
    if (slot === " ") words.push([]);
    else words.at(-1)?.push(index);
  });
  return words;
};

export function LetterTiles({ shape, letters, isSolved }: Props) {
  const words = wordsIn(shape);
  const shown = arabicNumber(Object.keys(letters).length);
  const count = arabicNumber(words.flat().length);
  const shownLook = isSolved ? "solved" : "shown";

  return (
    <LayoutAnimationConfig skipEntering>
      <View accessible aria-label={`انكشف ${shown} من ${count} حروف`} style={styles.words}>
        {words.map(word => (
          <View key={word[0]} style={styles.word}>
            {word.map(index => (
              <View key={index} style={styles.tile(letters[index] === undefined ? "hidden" : shownLook)}>
                {letters[index] === undefined ? null : (
                  <Animated.View entering={TURN_OVER}>
                    <Text variant="title" tone={isSolved ? "success" : "highlight"}>
                      {letters[index]}
                    </Text>
                  </Animated.View>
                )}
              </View>
            ))}
          </View>
        ))}
      </View>
    </LayoutAnimationConfig>
  );
}

const styles = StyleSheet.create(theme => ({
  words: { gap: theme.space.sm, paddingVertical: theme.space.sm },
  word: { flexDirection: "row", justifyContent: "center", gap: theme.space.xs },
  tile: (look: Look) => ({
    flexShrink: 1,
    flexBasis: theme.size.tile,
    height: theme.size.tileTall,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderRadius: theme.radius.md,
    borderCurve: theme.curve,
    borderColor: { hidden: theme.colors.border, shown: theme.colors.highlight, solved: theme.colors.success }[look],
    backgroundColor: {
      hidden: theme.colors.background,
      shown: theme.colors.surfaceRaised,
      solved: theme.colors.successSurface,
    }[look],
  }),
}));
