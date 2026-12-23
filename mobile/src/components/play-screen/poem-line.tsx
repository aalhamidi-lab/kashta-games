import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";

interface Props {
  verse: string;
  poet: string;
}

export function PoemLine({ verse, poet }: Props) {
  return (
    <View style={styles.verse}>
      {verse.split(" | ").map(half => (
        <Text key={half} variant="title" tone="highlight" style={styles.words}>
          {half}
        </Text>
      ))}
      {poet === "" ? null : (
        <Text variant="caption" tone="muted" style={styles.words}>
          {`✍️ ${poet}`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  verse: { gap: theme.space.sm, paddingVertical: theme.space.md },
  words: { textAlign: "center" },
}));
