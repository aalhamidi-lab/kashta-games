import * as v from "valibot";

import { chosenOrEvery, quizCategories } from "#content/categories.ts";
import { DECKS, EditSchema, type Deck, type Edit } from "#content/edits.ts";
import oldIds from "#content/old-site-ids.json";
import type { Bank } from "#content/schema.ts";
import { DEFAULT_SETTINGS, SettingsSchema, type Settings } from "#game/index.ts";

const COMPLETE_VERSION = 10;

// why: a deck that the old site never knew must not count as emptied by the owner.
const NEW_DECKS = [
  "balloons",
  "places",
  "habits",
  "hellos",
  "tastes",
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
type OldDeck = Exclude<Deck, (typeof NEW_DECKS)[number]>;
const isOldDeck = (deck: Deck): deck is OldDeck => !NEW_DECKS.some(one => one === deck);

// why: what was added here since then was never in the old site, so its owner cannot have removed it.
const KNOWN = new Set(Object.values(oldIds).flat());

const list = v.optional(v.array(v.unknown()), []);
const texts = v.optional(v.array(v.string()), []);
const text = v.fallback(v.string(), "");
const names = v.fallback(v.array(v.string()), []);

const OldContentSchema = v.object({
  qbank: v.fallback(v.number(), 0),
  questions: list,
  topics: texts,
  stories: texts,
  wisdom: texts,
  polls: list,
  words: list,
  lines: list,
  images: texts,
});

// what: a short stable name for a text, so importing twice finds the same item instead of adding it again.
const nameFor = (source: string) => {
  const hash = Array.from(source).reduce((sum, letter) => (sum * 31 + (letter.codePointAt(0) ?? 0)) % 2_147_483_647, 7);
  return hash.toString(36).padStart(6, "0");
};

const EMPTY_ROW = "سطر فاضي";

const LETTER: Record<OldDeck, string> = {
  questions: "q",
  topics: "t",
  stories: "s",
  wisdom: "w",
  polls: "p",
  words: "c",
  lines: "l",
};

const labelOf = (item: object) => {
  if ("halves" in item && Array.isArray(item.halves)) return item.halves.join(" | ");
  const label = "word" in item ? item.word : "text" in item && item.text;
  return typeof label === "string" ? label : "";
};

const tuple = (raw: unknown) => (Array.isArray(raw) ? (raw as unknown[]) : []);

const READ: Record<OldDeck, (raw: unknown) => object> = {
  questions: raw => {
    const [category, question, answer, wrong, reference, level] = tuple(raw);
    return {
      category,
      text: question,
      answer,
      wrong,
      reference: v.parse(text, reference),
      level: Number(level) || null,
    };
  },
  topics: raw => ({ text: raw }),
  stories: raw => ({ text: raw }),
  wisdom: raw => ({ text: raw }),
  polls: raw => {
    const [question, options] = tuple(raw);
    return { text: question, options };
  },
  words: raw => {
    const [hint, word] = tuple(raw);
    return { hint, word };
  },
  lines: raw => {
    const [verse, poet] = tuple(raw);
    return {
      halves: v
        .parse(text, verse)
        .split("|")
        .map(half => half.trim()),
      poet,
    };
  },
};

const readDeck = (deck: OldDeck, raws: unknown[], bank: Bank) => {
  const bundled = new Map<string, { id: string; level: number | null }>(bank[deck].map(item => [labelOf(item), item]));
  const rows = raws.map(raw => {
    const item = READ[deck](raw);
    const label = labelOf(item);
    const known = bundled.get(label);
    const parsed = v.safeParse(EditSchema, {
      deck,
      // why: the old site gave a level to its questions only, and what it says nothing of is not a change.
      item: { id: known?.id ?? `${LETTER[deck]}-${nameFor(label)}`, level: known?.level ?? null, ...item },
    });
    const edit = parsed.success ? parsed.output : null;
    return { label, edit, isSame: edit !== null && JSON.stringify(edit.item) === JSON.stringify(known) };
  });
  const labels = new Set(rows.map(({ label }) => label));
  return {
    deck,
    edits: rows.flatMap(({ edit, isSame }) => (edit === null || isSame ? [] : [edit])),
    skipped: rows.filter(({ edit }) => edit === null).map(({ label }) => label || EMPTY_ROW),
    gone: [...bundled].filter(([label, { id }]) => KNOWN.has(id) && !labels.has(label)).map(([, { id }]) => id),
  };
};

const readSettings = (raw: unknown, bank: Bank): Settings => {
  const old = v.parse(v.record(v.string(), v.unknown()), raw);
  const level = Number(old.lvl);
  const sources: Record<string, Settings["topics"]> = { img: "images", txt: "texts" };
  const parsed = v.safeParse(SettingsSchema, {
    title: old.title ?? DEFAULT_SETTINGS.title,
    tagline: old.sub ?? DEFAULT_SETTINGS.tagline,
    seats: old.slots ?? DEFAULT_SETTINGS.seats,
    talkSeconds: old.dur ?? DEFAULT_SETTINGS.talkSeconds,
    rateSeconds: old.rtime ?? DEFAULT_SETTINGS.rateSeconds,
    topics: sources[String(old.src)] ?? "mix",
    answerSeconds: old.qtime ?? DEFAULT_SETTINGS.answerSeconds,
    quizCount: old.qcount ?? DEFAULT_SETTINGS.quizCount,
    fastCount: old.fcount ?? DEFAULT_SETTINGS.fastCount,
    level: level === 1 || level === 2 || level === 3 ? level : null,
    categories: chosenOrEvery(quizCategories(bank.questions), v.parse(names, old.cats)),
  });
  return parsed.success ? parsed.output : DEFAULT_SETTINGS;
};

export interface OldSite {
  edits: Edit[];
  removed: Record<string, string[]>;
  // what: the items that break a rule here, by their text, so the owner can add them again by hand.
  skipped: string[];
  images: string[];
  settings: Settings;
}

export const fromOldSite = (raw: unknown, bank: Bank): OldSite => {
  const old = v.parse(OldContentSchema, raw);
  const decks = DECKS.filter(isOldDeck).map(deck => readDeck(deck, old[deck], bank));
  // why: an old copy that was never upgraded lacks newer questions because it is old, not because the owner removed them.
  const isComplete = old.qbank >= COMPLETE_VERSION;
  return {
    edits: decks.flatMap(({ edits }) => edits),
    removed: Object.fromEntries(decks.map(({ deck, gone }) => [deck, isComplete ? gone : []])),
    skipped: decks.flatMap(({ skipped }) => skipped),
    images: old.images,
    settings: readSettings(raw, bank),
  };
};
