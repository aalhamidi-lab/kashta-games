import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";

type Look = "loose" | "placed" | "used";

interface TokenProps {
  look?: Look;
  onPress?: () => void;
  children: string;
}

interface WordTokensProps {
  children: ReactNode;
}

function WordTokensRoot({ children }: WordTokensProps) {
  return <View style={styles.tokens}>{children}</View>;
}

function Token({ look = "loose", onPress, children }: TokenProps) {
  const isUsed = look === "used";

  return (
    <Pressable
      variant="surface"
      disabled={isUsed || onPress === undefined}
      defaultOpacity={isUsed ? 0.3 : 1}
      onPress={onPress}
      style={styles.token(look)}
    >
      <Text weight="bold" tone={look === "placed" ? "highlight" : "default"}>
        {children}
      </Text>
    </Pressable>
  );
}

export const WordTokens = Object.assign(WordTokensRoot, { Token });

const styles = StyleSheet.create(theme => ({
  tokens: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: theme.space.sm },
  token: (look: Look) => ({
    borderWidth: 2,
    borderColor: look === "placed" ? theme.colors.highlight : theme.colors.border,
    backgroundColor: look === "placed" ? theme.colors.highlightSurface : theme.colors.surfaceRaised,
  }),
}));
