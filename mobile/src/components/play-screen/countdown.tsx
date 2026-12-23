import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Meter } from "@/components/ui/meter";
import { Text } from "@/components/ui/text";
import { useSecondsLeft } from "@/hooks/use-seconds-left";
import { arabicNumber } from "@/utils/arabic-number";

const HURRY_SECONDS = 5;

interface Props {
  end: number;
  secs: number;
  tone?: "accent" | "highlight";
}

export function Countdown({ end, secs, tone = "accent" }: Props) {
  const left = useSecondsLeft(end);

  return (
    <View accessible role="timer" aria-label={`باقي ${arabicNumber(left)} ثانية`} style={styles.countdown}>
      <Text variant="timer" tone={left <= HURRY_SECONDS ? "danger" : tone} style={styles.number}>
        {arabicNumber(left)}
      </Text>
      <Meter pace="second" tone={tone} fraction={Math.max(0, left - 1) / secs} />
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  countdown: { flexDirection: "row", alignItems: "center", gap: theme.space.md },
  number: { minWidth: theme.size.tileTall, textAlign: "center" },
}));
