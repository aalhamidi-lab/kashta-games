import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

interface Props {
  name: string;
  isGuest: boolean;
  onRemove: () => void;
}

export function SeatRow({ name, isGuest, onRemove }: Props) {
  return (
    <View style={styles.row}>
      <Text weight="bold" style={styles.name}>
        {name}
      </Text>
      {isGuest ? (
        <Text variant="caption" tone="muted">
          بدون جوال
        </Text>
      ) : null}
      <Button variant="ghost" aria-label={`شيل ${name}`} onPress={onRemove}>
        <Button.Text>شيله</Button.Text>
      </Button>
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  name: { flex: 1, textAlign: "start" },
}));
