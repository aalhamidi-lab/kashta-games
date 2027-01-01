import type { GameView, Segment } from "#game/index.ts";
import { ALONE_POLL_GUIDE, HOST_GUIDE, PLAYER_GUIDE, SOLO_GUIDE } from "#web/copy/guides.ts";
import { isAlone } from "#web/table/one-phone.ts";

const KEEPS_PHONE = new Set<Segment>(["dish", "sure", "balloons", "whack", "globe", "search"]);

// why: an evening is planned before anyone has arrived, and its host asks how it goes with everyone there.
export const eveningGuideFor = (segment: Segment, { isOnePhone, isHost }: Pick<GameView, "isOnePhone" | "isHost">) => {
  if (isOnePhone) return SOLO_GUIDE[segment];
  return (isHost ? HOST_GUIDE : PLAYER_GUIDE)[segment];
};

// what: how a segment is played, in the words of whoever holds this phone.
export const guideFor = (segment: Segment, view: Pick<GameView, "people" | "isHost" | "isOnePhone">) => {
  if (segment === "poll" && isAlone(view)) return ALONE_POLL_GUIDE;
  // why: whoever plays alone passes the phone to nobody, and only wants to know what to do with it.
  const isKept = view.isOnePhone && isAlone(view) && KEEPS_PHONE.has(segment);
  return isKept ? PLAYER_GUIDE[segment] : eveningGuideFor(segment, view);
};

// why: a television speaks to the whole room, and when there is one phone the room plays around it.
export const roomGuideFor = (segment: Segment, { people, isOnePhone }: Pick<GameView, "people" | "isOnePhone">) =>
  guideFor(segment, { people, isOnePhone, isHost: false });
