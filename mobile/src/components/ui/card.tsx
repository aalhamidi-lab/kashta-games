import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";

interface CardProps {
  children: ReactNode;
}

function CardRoot({ children }: CardProps) {
  return <View style={styles.card}>{children}</View>;
}

function CardTitle({ children }: CardProps) {
  return (
    <Text variant="heading" accessibilityRole="header">
      {children}
    </Text>
  );
}

export const Card = Object.assign(CardRoot, { Title: CardTitle });

const styles = StyleSheet.create(theme => ({
  card: {
    gap: theme.space.md,
    padding: theme.space.lg,
    borderRadius: theme.radius.lg,
    borderCurve: theme.curve,
    backgroundColor: theme.colors.surface,
  },
}));
