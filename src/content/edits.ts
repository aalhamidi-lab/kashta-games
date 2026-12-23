import * as v from "valibot";

import {
  BankSchema,
  LineSchema,
  PollSchema,
  PromptSchema,
  QuestionSchema,
  WordSchema,
  type Bank,
} from "#content/schema.ts";

export const DECKS = ["questions", "topics", "stories", "wisdom", "polls", "words", "lines"] as const;
export type Deck = (typeof DECKS)[number];

export const EditSchema = v.variant("deck", [
  v.object({ deck: v.literal("questions"), item: QuestionSchema }),
  v.object({ deck: v.literal("topics"), item: PromptSchema }),
  v.object({ deck: v.literal("stories"), item: PromptSchema }),
  v.object({ deck: v.literal("wisdom"), item: PromptSchema }),
  v.object({ deck: v.literal("polls"), item: PollSchema }),
  v.object({ deck: v.literal("words"), item: WordSchema }),
  v.object({ deck: v.literal("lines"), item: LineSchema }),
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

const putItems = (edits: SavedEdit[]): Bank => {
  const itemsOf = (deck: Deck): unknown[] =>
    edits.flatMap(edit => (edit.deck === deck && edit.item !== null ? [JSON.parse(edit.item) as unknown] : []));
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
    words: merged(bank.words, put.words, removed),
    lines: merged(bank.lines, put.lines, removed),
    images: bank.images,
  };
};
