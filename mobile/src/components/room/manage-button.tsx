import { router } from "expo-router";

import { HeaderButton } from "@/components/room/header-button";
import { useRoom } from "@/hooks/use-room";

export function ManageButton() {
  const { code } = useRoom();

  return (
    <HeaderButton
      icon={{ ios: "slider.horizontal.3", android: "tune" }}
      label="الإدارة"
      onPress={() => {
        router.push({ pathname: "/room/[code]/manage", params: { code } });
      }}
    />
  );
}
