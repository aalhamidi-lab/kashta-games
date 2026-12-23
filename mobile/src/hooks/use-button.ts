import { createContext, use } from "react";

import type { PressableVariant } from "@/components/ui/pressable";

export const ButtonContext = createContext<PressableVariant | null>(null);

export const useButton = () => {
  const variant = use(ButtonContext);
  if (variant === null) throw new Error("Button.Text must render inside Button");
  return variant;
};
