import { router } from "expo-router";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { Text } from "@/components/ui/text";

export function MissingRoom() {
  return (
    <Screen>
      <Screen.Scroll>
        <Card>
          <Card.Title>اللعبة مو موجودة</Card.Title>
          <Text tone="muted">تأكد من الرمز، أو ابدأ لعبة جديدة.</Text>
          <Button
            variant="primary"
            onPress={() => {
              router.dismissTo("/");
            }}
          >
            <Button.Text>ارجع للرئيسية</Button.Text>
          </Button>
        </Card>
      </Screen.Scroll>
    </Screen>
  );
}
