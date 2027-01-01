import { useState } from "react";
import * as v from "valibot";

import {
  isMuchShorter,
  LIMITS,
  mixEvening,
  planMinutes,
  suitsMood,
  swapFor,
  type Mood,
  type Segment,
} from "#game/index.ts";
import { MOODS, TIMES, USUAL_MINUTES } from "#web/mix/moods.ts";
import { readSaved, save } from "#web/saved.ts";
import { useAct, useView } from "#web/table/use-table.ts";

const FEWEST = 2;
const [, MOST] = LIMITS.seats;
// why: people are still on their way when the evening is planned, so it starts from a usual gathering.
const USUAL_PEOPLE = 6;

const WISH = "mix-wish";
const WishSchema = v.object({
  minutes: v.picklist(TIMES.map(({ minutes }) => minutes)),
  mood: v.picklist(MOODS.map(({ mood }) => mood)),
  count: v.optional(v.number()),
  fillers: v.optional(v.array(v.string())),
});

const moved = (segments: Segment[], place: number): Segment[] =>
  segments.map((segment, at) => {
    if (at === place - 1) return segments[place] ?? segment;
    return at === place ? (segments[place - 1] ?? segment) : segment;
  });

// what: an evening in the making. Nothing reaches the others before the host keeps it.
const lastPlace = (segments: Segment[]) => (segments.at(-1) === "closing" ? segments.length - 1 : segments.length);

// why: the titles and the crowning end an evening, so whatever is added comes before them.
const withAdded = (segments: Segment[], segment: Segment) => {
  const isEnding = (one: Segment) => one === "closing" || (one === "titles" && segment !== "titles");
  const first = segments.findIndex(isEnding);
  const place = first === -1 || !segments.slice(first).every(isEnding) ? lastPlace(segments) : first;
  return [...segments.slice(0, place), segment, ...segments.slice(place)];
};

export const useMix = (onDone: () => void) => {
  const act = useAct();
  const { plan, people, settings, removed } = useView();
  const seated = people.filter(({ isGone }) => !isGone).length;
  const isKept = plan.rest.length > 0;
  // why: a host who comes back to their mix swaps in the mood that they mixed it in.
  const [kept] = useState(() => (isKept ? readSaved(WISH, WishSchema) : null));
  const [minutes, setMinutes] = useState(kept?.minutes ?? USUAL_MINUTES);
  const [mood, setMood] = useState<Mood>(kept?.mood ?? "mixed");
  const [count, setCount] = useState(Math.max(seated, kept?.count ?? (seated > 1 ? seated : USUAL_PEOPLE)));
  const [draft, setDraft] = useState<Segment[] | null>(isKept ? plan.rest : null);
  const [before, setBefore] = useState<Segment[]>([]);
  const [isShort, setIsShort] = useState(false);
  // why: the host is told of those that came from another mood, but not of what they added themselves.
  const [fillers, setFillers] = useState<readonly string[]>(kept?.fillers ?? []);
  const [asked, setAsked] = useState<Segment | null>(null);
  const table = { people: count, settings };
  const total = planMinutes(draft ?? [], table);
  const wish = { mood, people: count, settings, removed, random: Math.random };

  const change = (edit: (segments: Segment[]) => Segment[]) => setDraft(now => now && edit(now));
  const keep = (rest: Segment[]) => {
    save(WISH, { minutes, mood, count, fillers: [...fillers] });
    void act({ type: "plan", rest });
    onDone();
  };
  const mix = () => {
    const evening = mixEvening({ ...wish, minutes }, before);
    setIsShort(isMuchShorter(planMinutes(evening, table), minutes));
    setFillers(evening.filter(segment => segment !== "closing" && !suitsMood(segment, mood)));
    setDraft(evening);
  };
  return {
    wish: { minutes, mood, count },
    setMinutes,
    setMood,
    canHaveFewer: count > FEWEST,
    canHaveMore: count < MOST,
    addPeople: (more: number) => setCount(now => Math.min(MOST, Math.max(FEWEST, now + more))),
    draft,
    table,
    total,
    isShort: isShort && isMuchShorter(total, minutes),
    hasFillers: draft?.some(segment => fillers.includes(segment)) ?? false,
    // what: the segment that the host wants to know more about.
    asked,
    ask: setAsked,
    mix,
    startOver: () => {
      setBefore(draft ?? []);
      setDraft(null);
    },
    moveUp: (place: number) => change(segments => moved(segments, place)),
    remove: (segment: Segment) => change(segments => segments.filter(one => one !== segment)),
    // why: with few people and a long evening everything that suits them may already be in it.
    canSwap: (segment: Segment) => swapFor(segment, draft ?? [], { ...wish, random: () => 0 }) !== null,
    swap: (segment: Segment) => {
      const other = swapFor(segment, draft ?? [], wish);
      if (other === null) return;
      if (!suitsMood(other, mood)) setFillers(now => [...now, other]);
      change(segments => segments.map(one => (one === segment ? other : one)));
    },
    add: (segment: Segment) => change(segments => withAdded(segments, segment)),
    keep,
    isKept,
  };
};

export type Mixing = ReturnType<typeof useMix>;
