import type { GameView, Segment } from "#game/index.ts";
import { ALONE_POLL_GUIDE, HOST_GUIDE, PLAYER_GUIDE, SOLO_GUIDE } from "#web/copy/guides.ts";
import { isAlone, isOnOnePhone } from "#web/table/one-phone.ts";

const KEEPS_PHONE = new Set<Segment>(["dish", "sure", "balloons", "whack", "globe", "search"]);

// what: how a segment is played, in the words of whoever holds this phone.
export const guideFor = (segment: Segment, view: Pick<GameView, "people" | "isHost">, isSolo: boolean) => {
  if (segment === "poll" && isAlone(view)) return ALONE_POLL_GUIDE;
  if (!view.isHost) return PLAYER_GUIDE[segment];
  if (!isSolo && !isOnOnePhone(view)) return HOST_GUIDE[segment];
  // why: whoever plays alone passes the phone to nobody, and only wants to know what to do with it.
  return (isAlone(view) && KEEPS_PHONE.has(segment) ? PLAYER_GUIDE : SOLO_GUIDE)[segment];
};

// why: an evening is planned before anyone has arrived, and its host asks how it goes with everyone there.
export const eveningGuideFor = (segment: Segment, isSolo: boolean) => (isSolo ? SOLO_GUIDE : HOST_GUIDE)[segment];

// why: a television speaks to the whole room, and when there is one phone the room plays around it.
export const roomGuideFor = (segment: Segment, view: Pick<GameView, "people">) => {
  if (segment === "poll" && isAlone(view)) return ALONE_POLL_GUIDE;
  return (isOnOnePhone(view) ? SOLO_GUIDE : PLAYER_GUIDE)[segment];
};
