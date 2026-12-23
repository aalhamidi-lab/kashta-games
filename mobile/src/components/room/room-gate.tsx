import { useValue } from "@legendapp/state/react";
import type { ReactNode } from "react";

import { MissingRoom } from "@/components/room/missing-room";
import { OpeningRoom } from "@/components/room/opening-room";
import { useRoom } from "@/hooks/use-room";

interface Props {
  children: ReactNode;
}

export function RoomGate({ children }: Props) {
  const { host, state$ } = useRoom();
  const isMissing = useValue(() => state$.link.get() === "missing");
  const isOpen = useValue(() => {
    const link = state$.link.get();
    return (link === "live" || link === "weak") && host?.state$.isLoaded.get() !== false;
  });

  if (isMissing) return <MissingRoom />;
  return isOpen ? children : <OpeningRoom />;
}
