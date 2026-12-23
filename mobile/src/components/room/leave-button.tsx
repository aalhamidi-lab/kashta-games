import { router } from "expo-router";

import { HeaderButton } from "@/components/room/header-button";

export function LeaveButton() {
  return (
    <HeaderButton
      icon={{ ios: "rectangle.portrait.and.arrow.right", android: "logout" }}
      label="اطلع"
      onPress={() => {
        router.dismissTo("/");
      }}
    />
  );
}
