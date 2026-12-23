import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";

interface Props {
  title: string;
  children: string;
}

export function GuideNote({ title, children }: Props) {
  return (
    <View style={styles.note}>
      <Text variant="caption" weight="bold" tone="highlight">
        {title}
      </Text>
      <Text variant="caption">{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  note: {
    gap: theme.space.xs,
    paddingVertical: theme.space.md,
    paddingHorizontal: theme.space.lg,
    borderStartWidth: 4,
    borderStartColor: theme.colors.highlight,
    borderRadius: theme.radius.sm,
    borderCurve: theme.curve,
    backgroundColor: theme.colors.sunken,
  },
}));
