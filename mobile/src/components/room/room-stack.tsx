import { useValue } from "@legendapp/state/react";
import { Stack, usePreventRemove } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";
import { useUnistyles } from "react-native-unistyles";

import { LeaveButton } from "@/components/room/leave-button";
import { ManageButton } from "@/components/room/manage-button";
import { useRoom } from "@/hooks/use-room";
import { DEFAULT_SETTINGS } from "@/modules/content";
import { isInPlay } from "@/modules/game";

export function RoomStack() {
  const { theme } = useUnistyles();
  const { host, state$ } = useRoom();
  const isHost = host !== null;
  const title = useValue(() => state$.game.title.get() ?? DEFAULT_SETTINGS.title);
  const wouldInterrupt = useValue(() => isHost && isInPlay(state$.game.get()));
  const [isLeaving, setIsLeaving] = useState(false);

  usePreventRemove(wouldInterrupt && !isLeaving, ({ repeat }) => {
    const leave = () => {
      setIsLeaving(true);
      repeat();
    };

    Alert.alert("تطلع واللعبة شغالة؟", "جوالك هو اللي يدير اللعبة، وإذا طلعت توقف عند الكل لين ترجع.", [
      { text: "كمّل اللعب", style: "cancel" },
      { text: "اطلع", style: "destructive", onPress: leave },
    ]);
  });

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.highlight,
        headerTitleStyle: {
          fontFamily: theme.text.heading.fontFamily,
          fontSize: theme.text.heading.fontSize,
          fontWeight: theme.text.heading.fontWeight,
        },
        headerTitleAlign: "center",
        headerShadowVisible: false,
        headerBackButtonDisplayMode: "minimal",
        statusBarStyle: "light",
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen
        name="index"
        options={{ title, headerLeft: LeaveButton, headerRight: isHost ? ManageButton : undefined }}
      />
      <Stack.Protected guard={isHost}>
        <Stack.Screen name="manage" options={{ title: "إدارة اللعبة" }} />
        <Stack.Screen name="results" options={{ title: "النتائج" }} />
      </Stack.Protected>
    </Stack>
  );
}
