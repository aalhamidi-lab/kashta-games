import { createContext, use } from "react";

import type { Host, Room } from "@/modules/room";

export const RoomContext = createContext<Room | null>(null);

export const useRoom = () => {
  const room = use(RoomContext);
  if (room === null) throw new Error("This part must render inside RoomSession");
  return room;
};

export const useHost = (): Host => {
  const { host } = useRoom();
  if (host === null) throw new Error("This part renders on the host's phone only");
  return host;
};
