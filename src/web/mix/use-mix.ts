import { useState } from "react";

import { LIMITS, mixEvening, planMinutes, swapFor, type Mood, type Segment } from "#game/index.ts";
import { USUAL_MINUTES } from "#web/mix/moods.ts";
import { useAct, useView } from "#web/table/use-table.ts";

const [FEWEST, MOST] = LIMITS.seats;
// why: people are still on their way when the evening is planned, so it starts from a usual gathering.
const USUAL_PEOPLE = 6;

const moved = (segments: Segment[], place: number): Segment[] =>
  segments.map((segment, at) => {
    if (at === place - 1) return segments[place] ?? segment;
    return at === place ? (segments[place - 1] ?? segment) : segment;
  });

// what: an evening in the making. Nothing reaches the others before the host keeps it.
export const useMix = (onDone: () => void) => {
  const act = useAct();
  const { plan, people, settings, removed } = useView();
  const seated = people.filter(({ isGone }) => !isGone).length;
  const [minutes, setMinutes] = useState(USUAL_MINUTES);
  const [mood, setMood] = useState<Mood>("mixed");
  const [count, setCount] = useState(Math.max(FEWEST, seated > 1 ? seated : USUAL_PEOPLE));
  const [draft, setDraft] = useState<Segment[] | null>(plan.rest.length > 0 ? plan.rest : null);
  const wish = { mood, people: count, settings, removed, random: Math.random };

  const change = (edit: (segments: Segment[]) => Segment[]) => setDraft(now => now && edit(now));
  const keep = (rest: Segment[]) => {
    void act({ type: "plan", rest });
    onDone();
  };
  return {
    wish: { minutes, mood, count },
    setMinutes,
    setMood,
    addPeople: (more: number) => setCount(now => Math.min(MOST, Math.max(FEWEST, now + more))),
    draft,
    table: { people: count, settings },
    total: planMinutes(draft ?? [], { people: count, settings }),
    mix: () => setDraft(mixEvening({ ...wish, minutes })),
    startOver: () => setDraft(null),
    moveUp: (place: number) => change(segments => moved(segments, place)),
    remove: (segment: Segment) => change(segments => segments.filter(one => one !== segment)),
    swap: (segment: Segment) =>
      change(segments => {
        const other = swapFor(segment, segments, wish);
        return other === null ? segments : segments.map(one => (one === segment ? other : one));
      }),
    // why: the crowning ends an evening, so whatever is added comes before it.
    add: (segment: Segment) =>
      change(segments =>
        segments.at(-1) === "closing" ? [...segments.slice(0, -1), segment, "closing"] : [...segments, segment]
      ),
    keep,
    isKept: plan.rest.length > 0,
  };
};

export type Mixing = ReturnType<typeof useMix>;
