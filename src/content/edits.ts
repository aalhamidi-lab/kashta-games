import * as v from "valibot";

import {
  DialSchema,
  SketchSchema,
  BalloonsSchema,
  BankSchema,
  BluffSchema,
  BombSchema,
  HabitSchema,
  HelloSchema,
  LineSchema,
  OutsiderSchema,
  PlaceSchema,
  PollSchema,
  PromptSchema,
  ProphetSchema,
  SearchSchema,
  SightsSchema,
  TabooSchema,
  TownSchema,
  QuestionSchema,
  TasteSchema,
  WordSchema,
  type Bank,
} from "#content/schema.ts";

export const DECKS = [
  "questions",
  "topics",
  "stories",
  "wisdom",
  "polls",
  "habits",
  "hellos",
  "tastes",
  "words",
  "lines",
  "balloons",
  "places",
  "towns",
  "prophets",
  "sights",
  "searches",
  "outsiders",
  "taboos",
  "bombs",
  "bluffs",
  "openings",
  "tales",
  "sketches",
  "dials",
] as const;
export type Deck = (typeof DECKS)[number];

export const EditSchema = v.variant("deck", [
  v.object({ deck: v.literal("questions"), item: QuestionSchema }),
  v.object({ deck: v.literal("topics"), item: PromptSchema }),
  v.object({ deck: v.literal("stories"), item: PromptSchema }),
  v.object({ deck: v.literal("wisdom"), item: PromptSchema }),
  v.object({ deck: v.literal("polls"), item: PollSchema }),
  v.object({ deck: v.literal("habits"), item: HabitSchema }),
  v.object({ deck: v.literal("hellos"), item: HelloSchema }),
  v.object({ deck: v.literal("tastes"), item: TasteSchema }),
  v.object({ deck: v.literal("words"), item: WordSchema }),
  v.object({ deck: v.literal("lines"), item: LineSchema }),
  v.object({ deck: v.literal("balloons"), item: BalloonsSchema }),
  v.object({ deck: v.literal("places"), item: PlaceSchema }),
  v.object({ deck: v.literal("towns"), item: TownSchema }),
  v.object({ deck: v.literal("prophets"), item: ProphetSchema }),
  v.object({ deck: v.literal("sights"), item: SightsSchema }),
  v.object({ deck: v.literal("searches"), item: SearchSchema }),
  v.object({ deck: v.literal("outsiders"), item: OutsiderSchema }),
  v.object({ deck: v.literal("taboos"), item: TabooSchema }),
  v.object({ deck: v.literal("bombs"), item: BombSchema }),
  v.object({ deck: v.literal("bluffs"), item: BluffSchema }),
  v.object({ deck: v.literal("openings"), item: PromptSchema }),
  v.object({ deck: v.literal("tales"), item: PromptSchema }),
  v.object({ deck: v.literal("sketches"), item: SketchSchema }),
  v.object({ deck: v.literal("dials"), item: DialSchema }),
]);

export type Edit = v.InferOutput<typeof EditSchema>;

// why: `item` is JSON text, and null marks an item the owner removed, so a bundled one stays gone after a release.
export interface SavedEdit {
  id: string;
  deck: string;
  item: string | null;
}

const merged = <T extends { id: string }>(items: T[], put: T[], removed: ReadonlySet<string>) => {
  const replacements = new Map(put.map(item => [item.id, item]));
  const known = new Set(items.map(item => item.id));
  const kept = items.filter(item => !removed.has(item.id)).map(item => replacements.get(item.id) ?? item);
  return [...kept, ...put.filter(item => !known.has(item.id))];
};

// why: an item saved under older rules may not fit the ones of today, and it must not stop every game.
const readItem = ({ deck, item }: SavedEdit): Edit[] => {
  if (item === null) return [];
  const read = v.safeParse(EditSchema, { deck, item: JSON.parse(item) as unknown });
  return read.success ? [read.output] : [];
};

const putItems = (edits: SavedEdit[]): Bank => {
  const saved = edits.flatMap(readItem);
  const itemsOf = (deck: Deck) => saved.filter(edit => edit.deck === deck).map(({ item }) => item);
  return v.parse(BankSchema, Object.fromEntries(DECKS.map(deck => [deck, itemsOf(deck)])));
};

// why: edits stay apart from the bundled bank, so a release with new questions never overwrites the owner's own.
export const withEdits = (bank: Bank, edits: SavedEdit[]): Bank => {
  const removed = new Set(edits.filter(edit => edit.item === null).map(edit => edit.id));
  const put = putItems(edits);
  return {
    questions: merged(bank.questions, put.questions, removed),
    topics: merged(bank.topics, put.topics, removed),
    stories: merged(bank.stories, put.stories, removed),
    wisdom: merged(bank.wisdom, put.wisdom, removed),
    polls: merged(bank.polls, put.polls, removed),
    habits: merged(bank.habits, put.habits, removed),
    hellos: merged(bank.hellos, put.hellos, removed),
    tastes: merged(bank.tastes, put.tastes, removed),
    words: merged(bank.words, put.words, removed),
    lines: merged(bank.lines, put.lines, removed),
    balloons: merged(bank.balloons, put.balloons, removed),
    places: merged(bank.places, put.places, removed),
    towns: merged(bank.towns, put.towns, removed),
    prophets: merged(bank.prophets, put.prophets, removed),
    sights: merged(bank.sights, put.sights, removed),
    searches: merged(bank.searches, put.searches, removed),
    outsiders: merged(bank.outsiders, put.outsiders, removed),
    taboos: merged(bank.taboos, put.taboos, removed),
    bombs: merged(bank.bombs, put.bombs, removed),
    bluffs: merged(bank.bluffs, put.bluffs, removed),
    openings: merged(bank.openings, put.openings, removed),
    tales: merged(bank.tales, put.tales, removed),
    sketches: merged(bank.sketches, put.sketches, removed),
    dials: merged(bank.dials, put.dials, removed),
    images: bank.images,
    removed: bank.removed,
  };
};
