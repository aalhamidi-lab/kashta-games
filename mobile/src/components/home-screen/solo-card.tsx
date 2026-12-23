import { router } from "expo-router";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { SOLO_CODE } from "@/modules/room";

export function SoloCard() {
  return (
    <Card>
      <Card.Title>ما عندكم نت؟</Card.Title>
      <Text variant="caption" tone="muted">
        العبوا من جوال واحد: أنت تكتب الأسماء وتعطي النقاط، والجوال ينعرض للكل.
      </Text>
      <Button
        onPress={() => {
          router.push({ pathname: "/room/[code]", params: { code: SOLO_CODE } });
        }}
      >
        <Button.Text>العب من جوال واحد</Button.Text>
      </Button>
    </Card>
  );
}
