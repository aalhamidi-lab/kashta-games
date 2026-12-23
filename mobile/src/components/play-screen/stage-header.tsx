import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Pill } from "@/components/ui/pill";
import { Text } from "@/components/ui/text";

interface Props {
  label: string;
  progress?: string;
}

export function StageHeader({ label, progress }: Props) {
  return (
    <View style={styles.header}>
      <Pill label={label} />
      {progress === undefined ? null : (
        <Text variant="caption" tone="muted">
          {progress}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: theme.space.sm },
}));
