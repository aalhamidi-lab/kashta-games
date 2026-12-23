import { router } from "expo-router";
import { Alert } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useHost, useRoom } from "@/hooks/use-room";

export function NewGameCard() {
  const { code } = useRoom();
  const { actions } = useHost();

  const restart = async () => {
    if (await actions.restart()) router.dismissTo({ pathname: "/room/[code]", params: { code } });
  };

  const confirm = () => {
    Alert.alert("تبدأ لعبة جديدة؟", "كل اللاعبين والنقاط ينمسحون. الإعدادات تبقى مثل ما هي.", [
      { text: "لا", style: "cancel" },
      {
        text: "ابدأ من جديد",
        style: "destructive",
        onPress: () => {
          void restart();
        },
      },
    ]);
  };

  return (
    <Card>
      <Card.Title>لعبة جديدة</Card.Title>
      <Text variant="caption" tone="muted">
        احفظ صورة النتائج قبل، لأن اللعبة الجديدة تمسح كل اللاعبين والنقاط وتفتح التسجيل من جديد.
      </Text>
      <Button onPress={confirm}>
        <Button.Text>ابدأ لعبة جديدة</Button.Text>
      </Button>
    </Card>
  );
}
