import { StyleSheet } from "react-native-unistyles";

import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";

interface Props {
  label: string;
  selected?: boolean;
  onPress: () => void;
}

export function Chip({ label, selected = false, onPress }: Props) {
  return (
    <Pressable aria-selected={selected} onPress={onPress} style={styles.chip(selected)}>
      <Text variant="label" weight={selected ? "bold" : undefined} tone={selected ? "inverted" : "default"}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create(theme => ({
  chip: (selected: boolean) => ({
    borderWidth: 1,
    borderColor: selected ? theme.colors.accent : theme.colors.border,
    backgroundColor: selected ? theme.colors.accent : theme.colors.background,
  }),
}));
