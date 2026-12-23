import { router } from "expo-router";

import { useCreateRoom } from "@/api/room";
import { RecentRooms } from "@/components/home-screen/recent-rooms";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { hostedRoomsActions } from "@/stores/hosted-rooms-store";
import { formatError } from "@/utils/format-error";

export function NewRoomCard() {
  const {
    mutate: createRoom,
    isPending,
    error,
  } = useCreateRoom({
    mutationConfig: {
      onSuccess: room => {
        hostedRoomsActions.remember(room);
        router.push({ pathname: "/room/[code]", params: { code: room.code } });
      },
    },
  });

  return (
    <Card>
      <Button
        variant="primary"
        disabled={isPending}
        onPress={() => {
          createRoom();
        }}
      >
        <Button.Text>ابدأ لعبة جديدة وأنت المدير</Button.Text>
      </Button>
      <Text variant="caption" tone={error === null ? "muted" : "danger"} accessibilityLiveRegion="polite">
        {error === null
          ? "تصير مدير اللعبة من جوالك، وترسل الرابط لربعك يسجّلون أسماءهم ويلعبون من جوالاتهم."
          : formatError(error)}
      </Text>
      <RecentRooms />
    </Card>
  );
}
