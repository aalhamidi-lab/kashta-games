import { queryOptions } from "@tanstack/react-query";

import { fetchRoom } from "@/api/room/room.requests";
import type { Device } from "@/api/room/room.types";

export const roomQueries = {
  all: () => ["room"] as const,

  state: (device: Device) =>
    queryOptions({
      queryKey: [...roomQueries.all(), device],
      queryFn: ({ signal }) => fetchRoom(device, signal),
      meta: { persist: false },
    }),
};
