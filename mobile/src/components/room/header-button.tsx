import { StyleSheet } from "react-native-unistyles";

import { Icon, type IconName } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";

interface Props {
  icon: Required<Pick<IconName, "ios" | "android">>;
  label: string;
  onPress: () => void;
}

export function HeaderButton({ icon, label, onPress }: Props) {
  return (
    <Pressable variant="ghost" onPress={onPress} style={styles.button}>
      <Icon name={icon} tone="highlight" />
      <Text variant="label" weight="bold" tone="highlight">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create(theme => ({
  button: { flexDirection: "row", gap: theme.space.xs, paddingHorizontal: theme.space.xs },
}));
