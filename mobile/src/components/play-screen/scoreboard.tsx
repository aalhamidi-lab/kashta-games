import { useValue } from "@legendapp/state/react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { ScoreRow } from "@/components/score/score-row";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";
import { DEFAULT_SETTINGS } from "@/modules/content";
import { scoreRows } from "@/modules/game";
import { arabicNumber } from "@/utils/arabic-number";

export function Scoreboard() {
  const { isSolo, state$ } = useRoom();
  const roster = useValue(state$.game.roster);
  const scores = useValue(state$.game.scores);
  const slots = useValue(() => state$.game.slots.get() ?? DEFAULT_SETTINGS.slots);
  const rows = scoreRows({ roster, scores });
  const best = rows[0]?.points ?? 0;

  return (
    <Card>
      <View style={styles.header}>
        <Card.Title>النقاط</Card.Title>
        {isSolo ? null : (
          <Text variant="caption" tone="muted">
            {`اللاعبين: ${arabicNumber(roster.length)} من ${arabicNumber(slots)}`}
          </Text>
        )}
      </View>
      {rows.length === 0 ? <Text tone="muted">{isSolo ? "أضف الأسماء من «الإدارة»" : "ما سجّل أحد بعد"}</Text> : null}
      {rows.map(({ name, points }) => (
        <ScoreRow key={name} name={name} points={points} best={best} />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
