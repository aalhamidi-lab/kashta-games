import { useIsRestoring } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { hideAsync } from "expo-splash-screen";
import { useEffect } from "react";
import { useUnistyles } from "react-native-unistyles";

import { useHeartbeat } from "@/api/site";
import { device$ } from "@/stores/device-store";

export function RootNavigator() {
  const { theme } = useUnistyles();
  const isRestoring = useIsRestoring();

  useHeartbeat(device$.pid.peek());

  useEffect(() => {
    if (!isRestoring) void hideAsync();
  }, [isRestoring]);

  if (isRestoring) return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        statusBarStyle: "light",
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    />
  );
}
