import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { MushafText } from "@/components/ui/mushaf-text";
import { Text } from "@/components/ui/text";

type Tone = "default" | "success" | "danger";

export interface NewsItem {
  tone: Tone;
  text: string;
}

interface OutcomeProps {
  tone?: Tone;
  children: string;
}

interface NewsProps {
  item: NewsItem | null;
}

interface NextProps {
  children: string;
}

interface ReferenceProps {
  text: string | undefined;
}

function OutcomeRoot({ tone = "success", children }: OutcomeProps) {
  return (
    <Text weight="bold" tone={tone} accessibilityLiveRegion="polite" style={styles.words}>
      {children}
    </Text>
  );
}

function News({ item }: NewsProps) {
  return item === null ? null : <OutcomeRoot tone={item.tone}>{item.text}</OutcomeRoot>;
}

function Next({ children }: NextProps) {
  return (
    <Text variant="caption" tone="muted" style={styles.words}>
      {children}
    </Text>
  );
}

function Reference({ text = "" }: ReferenceProps) {
  if (text === "") return null;

  return (
    <View style={styles.reference}>
      <MushafText variant="caption" tone="muted" text={`📖 المرجع: ${text}`} />
    </View>
  );
}

export const Outcome = Object.assign(OutcomeRoot, { News, Next, Reference });

const styles = StyleSheet.create(theme => ({
  words: { textAlign: "center" },
  reference: { paddingTop: theme.space.xs },
}));
