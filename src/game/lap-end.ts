import { LAPS, playName } from "#game/lap.ts";
import { atTable } from "#game/people.ts";
import type { Game, Segment } from "#game/types.ts";
import { dueAlone } from "#game/whose-turn.ts";

export interface LapEnd {
  segment: Segment;
  hasPoints: boolean;
  // what: whoever came too late for the lap that ended.
  late: string[];
}

// why: it is news only for as long as what was on when it happened, and a new round has news of its own.
export const lapEnd = (game: Game): LapEnd | null => {
  const { finishedLap } = game;
  const segment = LAPS.find(({ part }) => part === finishedLap?.part)?.segment;
  if (finishedLap === null || segment === undefined || finishedLap.during !== playName(game)) return null;
  const { part, hasPoints, here } = finishedLap;
  const due = new Set(dueAlone(game, part));
  const late = atTable(game).filter(({ id }) => due.has(id) || !here.includes(id));
  return { segment, hasPoints, late: late.map(({ id }) => id) };
};
