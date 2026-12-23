import { useValue } from "@legendapp/state/react";
import { router } from "expo-router";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useRoom } from "@/hooks/use-room";

export function ResultsCard() {
  const { code, state$ } = useRoom();
  const isEmpty = useValue(() => state$.game.roster.length === 0);

  return (
    <Card>
      <Card.Title>النتائج</Card.Title>
      <Text variant="caption" tone="muted">
        صورة فيها ترتيب اللاعبين ونقاطهم، تحفظها أو ترسلها للقروب.
      </Text>
      <Button
        variant="secondary"
        disabled={isEmpty}
        onPress={() => {
          router.push({ pathname: "/room/[code]/results", params: { code } });
        }}
      >
        <Button.Text>النتائج كصورة</Button.Text>
      </Button>
    </Card>
  );
}
