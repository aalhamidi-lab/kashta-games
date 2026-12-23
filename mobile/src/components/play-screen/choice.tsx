import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { MushafText } from "@/components/ui/mushaf-text";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";

export type Verdict = "open" | "right" | "wrong";

interface Props {
  text: string;
  isVerse?: boolean;
  verdict: Verdict;
  isMine: boolean;
  votes?: string;
  disabled: boolean;
  onPress: () => void;
}

const MARK: Record<Verdict, string | null> = { open: null, right: "✓", wrong: "✗" };
const FADED = 0.5;

export function Choice({ text, isVerse, verdict, isMine, votes, disabled, onPress }: Props) {
  const isJudged = verdict === "right" || (verdict === "wrong" && isMine);
  const tone = { open: "default", right: "success", wrong: isMine ? "danger" : "default" } as const;

  return (
    <Pressable
      variant="surface"
      aria-selected={isMine}
      disabled={disabled}
      defaultOpacity={verdict === "wrong" && !isMine ? FADED : 1}
      onPress={onPress}
      style={styles.choice(verdict, isMine)}
    >
      {isJudged ? (
        <Text weight="bold" tone={tone[verdict]}>
          {MARK[verdict]}
        </Text>
      ) : null}
      <View style={styles.words}>
        <MushafText weight="bold" tone={tone[verdict]} text={text} isVerse={isVerse} />
      </View>
      {isJudged && isMine ? <Text variant="caption">جوابك</Text> : null}
      {votes === undefined ? null : (
        <Text variant="caption" tone="muted">
          {votes}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create(theme => ({
  choice: (verdict: Verdict, isMine: boolean) => ({
    flexDirection: "row",
    flexGrow: 1,
    gap: theme.space.sm,
    minHeight: theme.size.option,
    borderWidth: 2,
    borderColor: {
      open: isMine ? theme.colors.highlight : "transparent",
      right: theme.colors.success,
      wrong: isMine ? theme.colors.danger : "transparent",
    }[verdict],
    backgroundColor: verdict === "right" ? theme.colors.successSurface : theme.colors.surfaceRaised,
  }),
  words: { flexShrink: 1 },
}));
