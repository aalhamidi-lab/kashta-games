import { useValue } from "@legendapp/state/react";
import type { ReactNode } from "react";

import { RoomSession } from "@/components/room/room-session";
import { hostKeyOf } from "@/stores/hosted-rooms-store";

interface Props {
  code: string;
  children: ReactNode;
}

export function RoomProvider({ code, children }: Props) {
  const hostKey = useValue(() => hostKeyOf(code));

  return (
    <RoomSession key={`${code}:${hostKey ?? "player"}`} code={code} hostKey={hostKey}>
      {children}
    </RoomSession>
  );
}
