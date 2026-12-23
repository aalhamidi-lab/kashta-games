import { useKeepAwake } from "expo-keep-awake";
import { useEffect, useState, type ReactNode } from "react";

import { RoomContext } from "@/hooks/use-room";
import { openRoom } from "@/modules/room";

interface Props {
  code: string;
  hostKey: string | null;
  children: ReactNode;
}

export function RoomSession({ code, hostKey, children }: Props) {
  const [room] = useState(() => openRoom(code, hostKey));

  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  useEffect(() => room.start(), [room]);

  return <RoomContext value={room}>{children}</RoomContext>;
}
