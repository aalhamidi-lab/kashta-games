import { useValue } from "@legendapp/state/react";
import { Share } from "react-native";

import { Button } from "@/components/ui/button";
import type { PressableVariant } from "@/components/ui/pressable";
import { useRoom } from "@/hooks/use-room";
import { DEFAULT_SETTINGS } from "@/modules/content";
import { roomLink } from "@/utils/room-link";

interface Props {
  variant: PressableVariant;
}

export function ShareRoomButton({ variant }: Props) {
  const { code, state$ } = useRoom();
  const title = useValue(() => state$.game.title.get() ?? DEFAULT_SETTINGS.title);

  return (
    <Button
      variant={variant}
      onPress={() => {
        void Share.share({ message: `تعال العب معنا في «${title}». رمز اللعبة: ${code}\n${roomLink(code)}` });
      }}
    >
      <Button.Text>شارك الرابط</Button.Text>
    </Button>
  );
}
