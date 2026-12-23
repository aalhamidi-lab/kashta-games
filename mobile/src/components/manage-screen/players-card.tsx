import { useValue } from "@legendapp/state/react";
import { Alert } from "react-native";

import { SeatRow } from "@/components/manage-screen/seat-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InlineForm } from "@/components/ui/inline-form";
import { Text } from "@/components/ui/text";
import { useHost, useRoom } from "@/hooks/use-room";

const MAX_NAME_LENGTH = 30;

export function PlayersCard() {
  const { isSolo } = useRoom();
  const { state$: host$, actions } = useHost();
  const seats = useValue(host$.seats);
  const isEmpty = seats.length === 0;

  const confirmClear = () => {
    Alert.alert("تمسح كل اللاعبين؟", "الأسماء كلها تنشال، ويسجّلون من جديد.", [
      { text: "لا", style: "cancel" },
      {
        text: "امسح الكل",
        style: "destructive",
        onPress: () => {
          void actions.clearSeats();
        },
      },
    ]);
  };

  return (
    <Card>
      <Card.Title>اللاعبين</Card.Title>
      {isEmpty ? <Text tone="muted">{isSolo ? "أضف الأسماء من هنا" : "ما سجّل أحد بعد"}</Text> : null}
      {seats.map(({ pid, name, manual }) => (
        <SeatRow
          key={pid}
          name={name}
          isGuest={manual && !isSolo}
          onRemove={() => {
            void actions.removeSeat(pid);
          }}
        />
      ))}
      <InlineForm
        placeholder={isSolo ? "اسم اللاعب" : "لاعب بدون جوال"}
        action="أضف"
        maxLength={MAX_NAME_LENGTH}
        returnKeyType="done"
        submitBehavior="submit"
        onSubmit={actions.addGuest}
      />
      {isEmpty ? null : (
        <Button onPress={confirmClear}>
          <Button.Text>{isSolo ? "امسح كل اللاعبين" : "امسح كل اللاعبين وافتح التسجيل من جديد"}</Button.Text>
        </Button>
      )}
    </Card>
  );
}
