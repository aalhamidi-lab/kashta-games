import { useValue } from "@legendapp/state/react";
import { impactAsync } from "expo-haptics";
import { Alert, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Text } from "@/components/ui/text";
import { useHost, useRoom } from "@/hooks/use-room";
import { arabicNumber } from "@/utils/arabic-number";

export function PointsCard() {
  const { state$ } = useRoom();
  const { actions } = useHost();
  const roster = useValue(state$.game.roster);
  const scores = useValue(state$.game.scores);
  const canUndo = useValue(() => state$.game.hist.length > 0);

  const confirmClear = () => {
    Alert.alert("تصفّر النقاط؟", "كل اللاعبين يرجعون صفر، وما ترجع نقاطهم.", [
      { text: "لا", style: "cancel" },
      { text: "صفّر النقاط", style: "destructive", onPress: actions.clearPoints },
    ]);
  };

  return (
    <Card>
      <Card.Title>النقاط اليدوية</Card.Title>
      <Text variant="caption" tone="muted">
        {roster.length === 0 ? "ما سجّل أحد للحين." : "اضغط اسم اللاعب عشان تعطيه ١٠ نقاط، مثلاً إذا جاوب بصوته."}
      </Text>
      <View style={styles.names}>
        {roster.map(name => (
          <Chip
            key={name}
            label={`${name} (${arabicNumber(scores[name] ?? 0)})`}
            onPress={() => {
              void impactAsync();
              actions.givePoints(name);
            }}
          />
        ))}
      </View>
      <View style={styles.names}>
        <Button disabled={!canUndo} onPress={actions.undoPoints}>
          <Button.Text>تراجع عن آخر نقاط</Button.Text>
        </Button>
        <Button disabled={!canUndo} onPress={confirmClear}>
          <Button.Text>صفّر النقاط</Button.Text>
        </Button>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create(theme => ({
  names: { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm },
}));
