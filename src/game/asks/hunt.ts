import { HIT_POINTS } from "#game/rules.ts";
import type { Ask, Award, HuntAsk, Refusal } from "#game/types.ts";

// why: a phone's idea of the time is a little off, and whatever is hit in its last moment still counts.
const SLACK_MS = 300;

export const isHunt = (ask: Ask): ask is HuntAsk => ask.kind === "balloons" || ask.kind === "whack";

const isRightOne = ({ targets }: HuntAsk, place: number) => targets[place]?.isRight === true;

export const rightTargets = (ask: HuntAsk) => [...ask.targets.keys()].filter(place => isRightOne(ask, place));

// what: every hit of one person, with what it changed. A wrong one takes nothing from whoever has nothing.
export const hitsOf = (ask: HuntAsk, person: string | null) => {
  let total = 0;
  return (person === null ? [] : (ask.hits[person] ?? [])).map(target => {
    const isRight = isRightOne(ask, target);
    // why: the points stop at nothing after each hit and not only at the end, so a right one always adds what it says.
    const points = Math.max(0, total + (isRight ? HIT_POINTS : -HIT_POINTS)) - total;
    total += points;
    return { target, isRight, points };
  });
};

export const hasHitAll = (ask: HuntAsk, person: string) => {
  const hit = new Set(ask.hits[person]);
  return rightTargets(ask).every(place => hit.has(place));
};

export const hitPoints = (ask: HuntAsk, person: string) =>
  hitsOf(ask, person).reduce((sum, { points }) => sum + points, 0);

export const huntAwards = (ask: HuntAsk): Award[] =>
  Object.keys(ask.hits)
    .map(person => ({ person, points: hitPoints(ask, person) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points);

export interface Hit {
  target: number;
  at: number;
}

// what: why this hit does not count, or null when it does. `at` is when the finger landed.
export const hitRefusal = (ask: HuntAsk, person: string, { target: place, at }: Hit): Refusal | null => {
  const target = ask.targets[place];
  if (target === undefined) return "movedOn";
  if (hasHitAll(ask, person) || ask.hits[person]?.includes(place) === true) return "alreadyAnswered";

  const seenFor = at - ask.opensAt - target.after;
  if (seenFor < -SLACK_MS) return "tooEarly";
  return seenFor > ask.lasts + SLACK_MS || at > (ask.closedAt ?? ask.endsAt) + SLACK_MS ? "late" : null;
};
