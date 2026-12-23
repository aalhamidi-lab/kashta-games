import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { MushafText } from "@/components/ui/mushaf-text";

interface Props {
  text: string;
}

export function QuestionText({ text }: Props) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.question}>
      <MushafText variant="title" text={text} />
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  question: { paddingVertical: theme.space.sm },
}));
