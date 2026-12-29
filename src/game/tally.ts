import { isPartyStage } from "#game/party-stage.ts";
import { PLAYABLE } from "#game/rules.ts";
import type { Game, Segment } from "#game/types.ts";

// what: one play is a whole round, or all the turns that people take until the host chooses again.
const playOn = ({ stage, segment }: Game) => {
  if (stage?.kind === "round" || isPartyStage(stage)) return stage.id;
  return stage?.kind === "turn" ? (stage.round?.id ?? segment) : null;
};

export interface Tally {
  // why: a round shows many answers and a segment has many turns, and all of them are one play.
  counted: string | null;
  segment: Segment | null;
}

// what: names a segment once, at its first answer or its first talk. One that was only opened has not been played.
export const tally = (counted: string | null, before: Game, after: Game): Tally => {
  const play = playOn(after);
  if (play === null || play === counted) return { counted: play, segment: null };
  const segment = PLAYABLE.find(name => after.played[name] !== before.played[name]) ?? null;
  return { counted: segment === null ? counted : play, segment };
};
