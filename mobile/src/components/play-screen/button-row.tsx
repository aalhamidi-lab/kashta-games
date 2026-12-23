import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Button } from "@/components/ui/button";
import type { PressableVariant } from "@/components/ui/pressable";

interface RowProps {
  children: ReactNode;
}

interface ItemProps {
  variant?: PressableVariant;
  disabled?: boolean;
  onPress: () => void;
  children: string;
}

function ButtonRowRoot({ children }: RowProps) {
  return <View style={styles.row}>{children}</View>;
}

function Item({ children, ...rest }: ItemProps) {
  return (
    <View style={styles.item}>
      <Button {...rest}>
        <Button.Text>{children}</Button.Text>
      </Button>
    </View>
  );
}

export const ButtonRow = Object.assign(ButtonRowRoot, { Item });

const styles = StyleSheet.create(theme => ({
  row: { flexDirection: "row", gap: theme.space.sm },
  item: { flex: 1 },
}));
