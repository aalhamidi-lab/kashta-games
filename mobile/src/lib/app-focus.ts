import { focusManager } from "@tanstack/react-query";
import { AppState } from "react-native";

// why: a phone fires no browser focus event, so TanStack Query cannot tell when someone left the app or came back.
export const followAppFocus = () => {
  focusManager.setEventListener(setFocused => {
    const subscription = AppState.addEventListener("change", status => {
      setFocused(status !== "background");
    });
    return () => {
      subscription.remove();
    };
  });
};
