import type { ReactNode } from "react";
import { StyleSheet } from "react-native-unistyles";

import { Pressable, type PressableVariant } from "@/components/ui/pressable";
import { Text, type TextTone } from "@/components/ui/text";
import { ButtonContext, useButton } from "@/hooks/use-button";

interface ButtonRootProps {
  variant?: PressableVariant;
  disabled?: boolean;
  "aria-label"?: string;
  onPress: () => void;
  children: ReactNode;
}

interface ButtonTextProps {
  children: ReactNode;
}

const INK: Record<PressableVariant, TextTone> = {
  primary: "inverted",
  secondary: "inverted",
  surface: "default",
  ghost: "highlight",
};

function ButtonRoot({ variant = "surface", ...rest }: ButtonRootProps) {
  return (
    <ButtonContext value={variant}>
      <Pressable variant={variant} {...rest} />
    </ButtonContext>
  );
}

function ButtonText({ children }: ButtonTextProps) {
  const variant = useButton();

  return (
    <Text variant="label" weight="bold" tone={INK[variant]} style={styles.text}>
      {children}
    </Text>
  );
}

export const Button = Object.assign(ButtonRoot, { Text: ButtonText });

const styles = StyleSheet.create({
  text: { textAlign: "center" },
});
