import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";
import { arabicNumber } from "@/utils/arabic-number";

interface Props {
  steps: readonly string[];
}

export function Steps({ steps }: Props) {
  return (
    <View style={styles.steps}>
      {steps.map((step, index) => (
        <View key={step} style={styles.step}>
          <View style={styles.number}>
            <Text variant="caption" weight="bold" tone="inverted">
              {arabicNumber(index + 1)}
            </Text>
          </View>
          <Text variant="label" style={styles.words}>
            {step}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  steps: { gap: theme.space.md },
  step: { flexDirection: "row", gap: theme.space.md },
  number: {
    width: theme.size.step,
    height: theme.size.step,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.pill,
    borderCurve: theme.curve,
    backgroundColor: theme.colors.highlight,
  },
  words: { flex: 1 },
}));
