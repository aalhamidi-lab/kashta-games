import type { ReactNode } from "react";
import { View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { StyleSheet, withUnistyles } from "react-native-unistyles";

const ThemedScrollView = withUnistyles(KeyboardAwareScrollView, theme => ({ bottomOffset: theme.space.xxxl }));

interface Props {
  children: ReactNode;
}

function ScreenRoot({ children }: Props) {
  return <View style={styles.screen}>{children}</View>;
}

function ScreenScroll({ children }: Props) {
  return (
    <ThemedScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      {children}
    </ThemedScrollView>
  );
}

export const Screen = Object.assign(ScreenRoot, { Scroll: ScreenScroll });

const styles = StyleSheet.create((theme, rt) => ({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: {
    gap: theme.space.lg,
    width: "100%",
    maxWidth: theme.size.column,
    alignSelf: "center",
    paddingTop: theme.space.md,
    paddingHorizontal: theme.space.lg,
    paddingBottom: rt.insets.bottom + theme.space.xl,
  },
}));
