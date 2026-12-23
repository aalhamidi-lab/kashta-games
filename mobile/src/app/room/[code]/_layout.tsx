import { useLocalSearchParams } from "expo-router";

import { RoomProvider } from "@/components/room/room-provider";
import { RoomStack } from "@/components/room/room-stack";

export default function RoomLayout() {
  const { code } = useLocalSearchParams<{ code: string }>();

  return (
    <RoomProvider code={code}>
      <RoomStack />
    </RoomProvider>
  );
}
