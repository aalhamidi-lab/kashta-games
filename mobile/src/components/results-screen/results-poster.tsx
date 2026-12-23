import { useValue } from "@legendapp/state/react";
import { useState, type ComponentRef, type Ref } from "react";
import { Image, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { ScoreRow } from "@/components/score/score-row";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";
import { DEFAULT_SETTINGS } from "@/modules/content";
import { scoreRows } from "@/modules/game";
import { arabicNumber } from "@/utils/arabic-number";

const MEDALS = ["🥇", "🥈", "🥉"];
const DATE = new Intl.DateTimeFormat("ar-SA", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

interface Props {
  ref: Ref<ComponentRef<typeof View>>;
}

export function ResultsPoster({ ref }: Props) {
  const { state$ } = useRoom();
  const [today] = useState(() => DATE.format(new Date()));
  const title = useValue(() => state$.game.title.get() ?? DEFAULT_SETTINGS.title);
  const sub = useValue(() => state$.game.sub.get() ?? DEFAULT_SETTINGS.sub);
  const roster = useValue(state$.game.roster);
  const scores = useValue(state$.game.scores);
  const rows = scoreRows({ roster, scores });
  const best = rows[0]?.points ?? 0;

  return (
    <View ref={ref} collapsable={false} style={styles.poster}>
      <Image source={require("@/assets/images/mark.png")} style={styles.mark} />
      <Text variant="display" tone="highlight" style={styles.words}>
        {title}
      </Text>
      {sub === "" ? null : <Text style={styles.words}>{sub}</Text>}
      <Text variant="caption" tone="muted" style={styles.words}>
        {`النتائج النهائية · ${today}`}
      </Text>
      <View style={styles.rows}>
        {rows.map(({ name, points }, index) => (
          <ScoreRow
            key={name}
            name={name}
            points={points}
            best={best}
            badge={MEDALS[index] ?? arabicNumber(index + 1)}
          />
        ))}
      </View>
      <Text variant="caption" tone="muted" style={styles.words}>
        🧂 ملح اللمّة · allamma.pages.dev
      </Text>
    </View>
  );
}

const styles = StyleSheet.create(theme => ({
  poster: {
    gap: theme.space.sm,
    padding: theme.space.xl,
    alignItems: "center",
    backgroundColor: theme.colors.background,
  },
  mark: { width: theme.size.mark, height: theme.size.mark },
  rows: { gap: theme.space.sm, alignSelf: "stretch", paddingVertical: theme.space.lg },
  words: { textAlign: "center" },
}));
