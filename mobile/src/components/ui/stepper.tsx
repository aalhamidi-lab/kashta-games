import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { arabicNumber } from "@/utils/arabic-number";

interface Props {
  value: number;
  min: number;
  max: number;
  lessLabel: string;
  moreLabel: string;
  onChange: (value: number) => void;
}

export function Stepper({ value, min, max, lessLabel, moreLabel, onChange }: Props) {
  return (
    <View style={styles.stepper}>
      <Button
        aria-label={lessLabel}
        disabled={value <= min}
        onPress={() => {
          onChange(value - 1);
        }}
      >
        <Button.Text>−</Button.Text>
      </Button>
      <Text variant="title" style={styles.value} accessibilityLiveRegion="polite">
        {arabicNumber(value)}
      </Text>
      <Button
        aria-label={moreLabel}
        disabled={value >= max}
        onPress={() => {
          onChange(value + 1);
        }}
      >
        <Button.Text>+</Button.Text>
      </Button>
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  stepper: { flexDirection: "row", alignItems: "center", gap: theme.space.sm },
  value: { minWidth: theme.size.control, textAlign: "center" },
}));
