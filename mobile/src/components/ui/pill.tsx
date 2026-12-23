import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";

type Tone = "muted" | "success" | "danger" | "highlight";

interface Props {
  label: string;
  tone?: Tone;
}

export function Pill({ label, tone = "highlight" }: Props) {
  return (
    <View style={styles.pill(tone)}>
      <Text variant="caption" weight="bold" tone={tone}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  pill: (tone: Tone) => ({
    alignSelf: "center",
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.pill,
    borderCurve: theme.curve,
    borderWidth: 1,
    borderColor: {
      muted: theme.colors.border,
      success: theme.colors.success,
      danger: theme.colors.danger,
      highlight: theme.colors.surfaceRaised,
    }[tone],
    backgroundColor: tone === "highlight" ? theme.colors.surfaceRaised : theme.colors.background,
  }),
}));
