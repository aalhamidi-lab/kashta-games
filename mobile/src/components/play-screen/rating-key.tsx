import { StyleSheet } from "react-native-unistyles";

import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { arabicNumber } from "@/utils/arabic-number";

interface Props {
  value: number;
  isChosen: boolean;
  onPress: () => void;
}

export function RatingKey({ value, isChosen, onPress }: Props) {
  return (
    <Pressable
      variant={isChosen ? "secondary" : "surface"}
      aria-selected={isChosen}
      onPress={onPress}
      style={styles.key}
    >
      <Text variant="heading" tone={isChosen ? "inverted" : "default"}>
        {arabicNumber(value)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create(theme => ({
  key: { flex: 1, minHeight: theme.size.tileTall, paddingHorizontal: 0 },
}));
