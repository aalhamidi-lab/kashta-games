import type { StyleProp, ViewStyle } from "react-native";
import { Touchable, type TouchableProps } from "react-native-gesture-handler";
import { StyleSheet, withUnistyles } from "react-native-unistyles";

export type PressableVariant = "primary" | "secondary" | "surface" | "ghost";

interface Props extends Omit<TouchableProps, "style"> {
  variant?: PressableVariant;
  style?: StyleProp<ViewStyle>;
}

const ThemedTouchable = withUnistyles(Touchable);

const DIMMED = 0.45;

export function Pressable({ variant = "primary", disabled = false, style, ...rest }: Props) {
  return (
    <ThemedTouchable
      accessible
      role="button"
      aria-disabled={disabled}
      disabled={disabled}
      activeOpacity={0.7}
      defaultOpacity={disabled ? DIMMED : 1}
      style={[styles.base(variant), style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create(theme => ({
  base: (variant: PressableVariant) => ({
    alignItems: "center",
    justifyContent: "center",
    minHeight: theme.size.control,
    paddingVertical: theme.space.sm,
    paddingHorizontal: theme.space.lg,
    borderRadius: theme.radius.md,
    borderCurve: theme.curve,
    backgroundColor: {
      primary: theme.colors.accent,
      secondary: theme.colors.highlight,
      surface: theme.colors.surfaceRaised,
      ghost: "transparent",
    }[variant],
  }),
}));
