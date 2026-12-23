import { useValue } from "@legendapp/state/react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Meter } from "@/components/ui/meter";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";
import { lettersDue, wordPoints, type WordPuzzle } from "@/modules/game";
import { arabicNumber } from "@/utils/arabic-number";

const MOST_POINTS = wordPoints(0);

interface Props {
  q: WordPuzzle;
}

export function WordWorth({ q }: Props) {
  const { state$ } = useRoom();
  const points = useValue(() => wordPoints(lettersDue(q, state$.now.get())));

  return (
    <View style={styles.worth}>
      <Text variant="label" weight="bold" tone="highlight">
        {`النقاط: ${arabicNumber(points)}`}
      </Text>
      <Meter tone="highlight" fraction={points / MOST_POINTS} />
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  worth: { flexDirection: "row", alignItems: "center", gap: theme.space.md },
}));
