import { useMutation, useQueryClient } from "@tanstack/react-query";

import { roomQueries } from "@/api/room/room.keys";
import { createRoom, joinRoom } from "@/api/room/room.requests";
import type { MutationConfig } from "@/lib/react-query";

interface UseCreateRoomOptions {
  mutationConfig?: MutationConfig<typeof createRoom>;
}

export const useCreateRoom = ({ mutationConfig }: UseCreateRoomOptions = {}) =>
  useMutation({ ...mutationConfig, mutationFn: createRoom });

export const useJoinRoom = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: joinRoom,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roomQueries.all() }),
  });
};
