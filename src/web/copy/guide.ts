import type { GameView, Segment } from "#game/index.ts";
import { HOST_GUIDE, PLAYER_GUIDE, SOLO_GUIDE } from "#web/copy/segments.ts";
import { isOnOnePhone } from "#web/table/one-phone.ts";

// what: how a segment is played, in the words of whoever holds this phone.
export const guideFor = (segment: Segment, view: Pick<GameView, "people" | "isHost">, isSolo: boolean) => {
  if (!view.isHost) return PLAYER_GUIDE[segment];
  return (isSolo || isOnOnePhone(view) ? SOLO_GUIDE : HOST_GUIDE)[segment];
};

// why: a television speaks to the whole room, and when there is one phone the room plays around it.
export const roomGuideFor = (segment: Segment, view: Pick<GameView, "people">) =>
  (isOnOnePhone(view) ? SOLO_GUIDE : PLAYER_GUIDE)[segment];
