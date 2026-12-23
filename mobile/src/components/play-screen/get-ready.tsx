import { StyleSheet } from "react-native-unistyles";

import { Text } from "@/components/ui/text";
import { useSecondsLeft } from "@/hooks/use-seconds-left";
import { arabicNumber } from "@/utils/arabic-number";

interface Props {
  go: number;
}

export function GetReady({ go }: Props) {
  const left = useSecondsLeft(go);

  return (
    <Text variant="timer" tone="accent" style={styles.words}>
      {`استعدوا… ${arabicNumber(left)}`}
    </Text>
  );
}

const styles = StyleSheet.create(theme => ({
  words: { textAlign: "center", paddingVertical: theme.space.xxl },
}));
